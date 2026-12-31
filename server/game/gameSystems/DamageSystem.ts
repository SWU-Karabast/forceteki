import type { AbilityContext } from '../core/ability/AbilityContext';
import type { Card } from '../core/card/Card';
import {
    AbilityRestriction,
    CardType,
    DamageType,
    EffectName,
    EventName,
    GameStateChangeRequired,
    WildcardCardType
} from '../core/Constants';
import { EnumHelpers } from '../core/utils/EnumHelpers';
import { Helpers } from '../core/utils/Helpers';
import { CardTargetSystem, type ICardTargetSystemProperties } from '../core/gameSystem/CardTargetSystem';
import { addLastKnownInformationToEvent } from '../core/event/LastKnownInformation';
import { Contract } from '../core/utils/Contract';
import type { Attack } from '../core/attack/Attack';
import type { IDamagedOrDefeatedByAbility, IDamagedOrDefeatedByAttack, IDamageSource } from '../IDamageOrDefeatSource';
import { DamageSourceType } from '../IDamageOrDefeatSource';
import type { IUnitCard } from '../core/card/propertyMixins/UnitProperties';

export interface IDamagePropertiesBase extends ICardTargetSystemProperties {
    type: DamageType;
}

export interface ICombatDamageProperties extends IDamagePropertiesBase {
    type: DamageType.Combat;
    amount: number;

    /** The attack that is the source of the damage */
    sourceAttack: Attack;

    /** The source of the damage, if different from the attacker / defender card (e.g. Maul1 unit ability) */
    source?: Card;
}

/** Used for when an ability is directly dealing damage to a target (most common case for card implementations) */
export interface IAbilityDamageProperties extends IDamagePropertiesBase {
    type: DamageType.Ability;
    // LKI migration, temporary: the callback gets the live Card: engine callbacks hand out cards until D-40's
    // present switch.
    // The present switch hands it a current view (long-term-project-docs/lki-migration-guide.md, "Coming next").
    // Final form, roughly: `amount: number | ((unitCurrent: ICurrentUnitInPlayProperties) => number);`.
    amount: number | ((card: IUnitCard) => number);

    /** The source of the damage, if different from the card that triggered the ability */
    source?: Card;

    /** Whether this damage is indirect damage or not */
    isIndirect?: boolean;

    isUnpreventable?: boolean;

    /**
     * If true, this damage event does not consume {@link AbilityContext.pendingAbilityDamageIncrease}.
     * Used for damage events generated as portions of a distribution, where the increase has already
     * been applied to the total amount being distributed.
     */
    ignoreAbilityDamageIncrease?: boolean;

    /**
     * If true, the ability deals any excess damage somewhere else (e.g. Breach with an Overwhelm unit), so the
     * target is dealt only enough damage to defeat it (CR 9.0 1.9.11.A). See {@link DamageSystem.getDamageAmountDealtToCard}.
     */
    excessDamageRedirected?: boolean;
}

/** Used for abilities that use the excess damage from another instance of damage (currently just Blizzard Assault AT-AT) */
export interface IExcessDamageProperties extends IDamagePropertiesBase {
    type: DamageType.Excess;
    sourceEventForExcessDamage: any;

    /** Overrides the excess damage amount, e.g. when a damage modification effect changes it */
    amount?: number;

    /** The source of the damage, if different from the card that triggered the ability */
    source?: Card;
}

/** Used for "standard" Overwhelm when the event will be using the excess damage from a resolved attack damage event */
export interface IExcessDamageOverwhelmProperties extends IDamagePropertiesBase {
    type: DamageType.Overwhelm;
    sourceAttack: Attack;

    /**
     * Combat damage event that this Overwhelm damage is contingent on
     */
    contingentSourceEvent: any;
}

/** Used for the situation when the defender is defeated before the attack damage step so all damage becomes Overwhelm damage */
export interface IFullOverwhelmDamageProperties extends IDamagePropertiesBase {
    type: DamageType.Overwhelm;
    sourceAttack: Attack;
    amount: number;
}

type IOverwhelmDamageProperties = IExcessDamageOverwhelmProperties | IFullOverwhelmDamageProperties;

export type IDamageProperties =
  | ICombatDamageProperties
  | IAbilityDamageProperties
  | IExcessDamageProperties
  | IOverwhelmDamageProperties;

// TODO: for this and the heal system, need to figure out how to handle the situation where 0 damage
// is dealt / healed. Since the card is technically still a legal target but no damage was technically
// dealt / healed per the rules (SWU 8.30.3)
export class DamageSystem<TContext extends AbilityContext = AbilityContext, TProperties extends IDamageProperties = IAbilityDamageProperties> extends CardTargetSystem<TContext, TProperties> {
    public override readonly name: string = 'damage';
    public override readonly eventName = EventName.OnDamageDealt;

    protected override readonly targetTypeFilter = [WildcardCardType.Unit, CardType.Base];

    protected override defaultProperties: IAbilityDamageProperties = {
        amount: null,
        type: DamageType.Ability,
        isIndirect: false,
        isUnpreventable: false,
        excessDamageRedirected: false
    };

    /**
     * Returns the cards that dealt the damage in an `onDamageDealt` event: the dealing units for
     * combat and overwhelm damage, or the source card for ability and excess damage. Empty if none.
     */
    public static getDamageSourceCards(event): Card[] {
        Contract.assertTrue(event.name === EventName.OnDamageDealt);

        const damageSource: IDamageSource = event.damageSource;

        // Narrowed by field rather than by `type`: the attack variant's `type` spans two enums.
        if ('damageDealtBy' in damageSource) {
            return damageSource.damageDealtBy;
        }

        return damageSource.card ? [damageSource.card] : [];
    }

    /**
     * Returns how much damage an `onDamageDealt` event deals to its card, for abilities that care about the amount
     * (e.g. "when you deal 4 or more damage to a unit or base"). When an effect says where excess damage goes (an
     * Overwhelm attacker's combat damage, or ability damage with `excessDamageRedirected`), the unit is dealt only
     * enough damage to defeat it and the excess is dealt by a separate event (CR 9.0 1.9.11.A). Otherwise the unit
     * is dealt the full amount, even beyond its remaining HP.
     */
    public static getDamageAmountDealtToCard(event): number {
        Contract.assertTrue(event.name === EventName.OnDamageDealt);

        return DamageSystem.getDamageAmountFromEvent(event) - (event.redirectedExcessDamage ?? 0);
    }

    public eventHandler(event): void {
        const eventDamageAmount = DamageSystem.getDamageAmountFromEvent(event);

        event.damageDealt = event.card.addDamage(eventDamageAmount, event.damageSource);

        // excess damage can be "used up" by effects such as Overwhelm, making it unavailable for other effects such Blizzard Assault AT-AT
        // see unofficial dev ruling at https://nexus.cascadegames.com/resources/Rules_Clarifications/
        if (event.sourceEventForExcessDamage) {
            event.sourceEventForExcessDamage.availableExcessDamage = 0;
        }

        event.availableExcessDamage = eventDamageAmount - event.damageDealt;
    }

    /** The amount of damage a damage event deals. Excess and Overwhelm damage events may read it from the event they came from. */
    public static getDamageAmountFromEvent(event: any): number {
        if (event.amount != null) {
            return event.amount;
        }

        Contract.assertHasProperty(event, 'sourceEventForExcessDamage', 'Damage event does not have damage amount or source event to get excess damage amount from');
        Contract.assertHasProperty(event.sourceEventForExcessDamage, 'availableExcessDamage', 'Damage event is missing excess damage amount');

        // an ability damage increase (e.g. Ty Yorrick) only applies if there is excess damage left to deal
        const excessDamage = event.sourceEventForExcessDamage.availableExcessDamage;
        return excessDamage > 0 ? excessDamage + (event.abilityDamageIncrease ?? 0) : excessDamage;
    }

    public override canAffectInternal(card: Card, context: TContext, additionalProperties: Partial<TProperties> = {}, mustChangeGameState = GameStateChangeRequired.None): boolean {
        const properties = this.generatePropertiesFromContext(context);
        if (
            properties.type === DamageType.Overwhelm && 'contingentSourceEvent' in properties &&
            properties.contingentSourceEvent.availableExcessDamage === 0
        ) {
            return false;
        }

        if (!EnumHelpers.isAttackableZone(card.zoneName)) {
            return false;
        }

        // check cases where a game state change is required
        if (properties.isCost || mustChangeGameState !== GameStateChangeRequired.None) {
            if (
                card.hasRestriction(AbilityRestriction.ReceiveDamage, context) &&
                (properties.type !== DamageType.Ability || !properties.isIndirect && !properties.isUnpreventable)
            ) {
                return false;
            }

            if ('amount' in properties) {
                if (typeof properties.amount === 'function') {
                    Contract.assertTrue(card.isUnit());

                    if (properties.amount(card) === 0) {
                        return false;
                    }
                }

                if (properties.amount === 0) {
                    return false;
                }
            }

            if ('sourceEventForExcessDamage' in properties && properties.sourceEventForExcessDamage.availableExcessDamage === 0) {
                return false;
            }
        }

        return super.canAffectInternal(card, context);
    }

    protected override addPropertiesToEvent(event, card: Card, context: TContext, additionalProperties: Partial<TProperties>) {
        const properties = this.generatePropertiesFromContext(context, additionalProperties);
        super.addPropertiesToEvent(event, card, context, additionalProperties);

        event.type = properties.type;

        switch (properties.type) {
            case DamageType.Combat:
                this.addAttackDamagePropertiesToEvent(event, card, context, properties);
                break;
            case DamageType.Ability:
                this.addAbilityDamagePropertiesToEvent(event, card, context, properties);
                break;
            case DamageType.Excess:
                this.addExcessDamagePropertiesToEvent(event, card, context, properties);
                break;
            case DamageType.Overwhelm:
                this.addOverwhelmDamagePropertiesToEvent(event, card, context, properties);
                break;
            default:
                Contract.fail(`Unexpected damage type: ${properties['type']}`);
        }

        const explicitlyUnpreventable = 'isUnpreventable' in properties && properties.isUnpreventable;
        const isIndirect = 'isIndirect' in properties && properties.isIndirect;
        event.isUnpreventable = explicitlyUnpreventable || isIndirect || this.sourcesMakeDamageUnpreventable(event);

        Contract.assertTrue(card.canBeDamaged());

        const damageAmount = DamageSystem.getDamageAmountFromEvent(event);
        event.availableExcessDamage = damageAmount - Math.min(damageAmount, card.remainingHp);

        // Check if the damage will defeat the card, this can be used by abilities (e.g. Tarfful) to determine if the card will be defeated or not
        event.willDefeat = damageAmount >= card.remainingHp && !card.hasOngoingEffect(EffectName.CannotBeDefeatedByDamage);

        // Recorded at creation because availableExcessDamage is used up once the excess damage resolves (see getDamageAmountDealtToCard)
        event.redirectedExcessDamage = event.willDefeat && card.isUnit() && this.isExcessDamageRedirected(card, properties)
            ? damageAmount - card.remainingHp
            : 0;
    }

    private isExcessDamageRedirected(card: Card, properties: IDamageProperties): boolean {
        switch (properties.type) {
            case DamageType.Combat:
                // an Overwhelm attacker deals its excess combat damage to the defending player's base
                return card !== properties.sourceAttack.attacker && properties.sourceAttack.hasOverwhelm();
            case DamageType.Ability:
                return !!properties.excessDamageRedirected;
            default:
                return false;
        }
    }

    private addAttackDamagePropertiesToEvent(event: any, card: Card, context: TContext, properties: ICombatDamageProperties): void {
        Contract.assertNotNullLike(card);

        let damageDealtBy: IUnitCard[];

        if (properties.source) {
            const sourceArray = Helpers.asArray(properties.source);
            Contract.assertTrue(sourceArray.every((source) => source.isUnit()));
            damageDealtBy = sourceArray;
        } else if (event.isOverwhelmDamage) {
            damageDealtBy = [properties.sourceAttack.attacker];
        } else {
            if (card === properties.sourceAttack.attacker) {
                Contract.assertTrue(properties.sourceAttack.getAllTargets().some((target) => target.isUnit()));
                damageDealtBy = properties.sourceAttack.getAllTargets().filter((target) => target.isUnit()) as IUnitCard[];
            } else if (properties.sourceAttack.getAllTargets().some((target) => target === card)) {
                damageDealtBy = [properties.sourceAttack.attacker];
            } else {
                Contract.fail(`Combat damage is being dealt to card ${card.internalName} but it is not involved in the attack`);
            }
        }

        const attackDamageSource: IDamagedOrDefeatedByAttack = {
            type: DamageSourceType.Attack,
            attack: properties.sourceAttack,
            player: context.player,
            damageDealtBy,
            isOverwhelmDamage: false,
            event
        };

        event.damageSource = attackDamageSource;
        event.amount = properties.amount;
    }

    private addOverwhelmDamagePropertiesToEvent(event: any, card: Card, context: TContext, properties: IOverwhelmDamageProperties): void {
        Contract.assertTrue(card.isBase(), `Attempting to target non-base card ${card.internalName} with Overwhelm damage`);

        if ('amount' in properties && properties.amount != null) {
            event.amount = properties.amount;
        } else if ('contingentSourceEvent' in properties && properties.contingentSourceEvent != null) {
            event.sourceEventForExcessDamage = properties.contingentSourceEvent;
        } else {
            Contract.fail('Unexpected Overwhelm damage properties');
        }

        const overwhelmDamageSource: IDamagedOrDefeatedByAttack = {
            type: DamageSourceType.Attack,
            attack: properties.sourceAttack,
            player: context.player,
            damageDealtBy: [properties.sourceAttack.attacker],
            isOverwhelmDamage: true,
            event
        };

        event.damageSource = overwhelmDamageSource;
    }

    private addExcessDamagePropertiesToEvent(event: any, card: Card, context: TContext, properties: IExcessDamageProperties): void {
        const excessDamageSource: IDamagedOrDefeatedByAbility = {
            type: DamageSourceType.Ability,
            player: properties.source?.controller ?? context.player,
            card: properties.source ?? context.source,
            event
        };

        event.damageSource = excessDamageSource;
        event.sourceEventForExcessDamage = properties.sourceEventForExcessDamage;

        if (properties.amount != null) {
            event.amount = properties.amount;
        }

        // the excess damage amount is only known when the event resolves, so the increase is added then
        if (context.pendingAbilityDamageIncrease > 0) {
            event.abilityDamageIncrease = context.pendingAbilityDamageIncrease;
        }
    }

    private addAbilityDamagePropertiesToEvent(event: any, card: Card, context: TContext, properties: IAbilityDamageProperties): void {
        const abilityDamageSource: IDamagedOrDefeatedByAbility = {
            type: DamageSourceType.Ability,
            player: properties.source?.controller ?? context.player,
            card: properties.source ?? context.source,
            event
        };

        if (context.isTriggered() && context.event.name === EventName.OnCardDefeated) {
            // For the case where a stolen card is defeated, the card.controller has already reverted back
            // to the card's owner. We need to use the last known information to get the correct controller
            // for damage attribution (e.g. for Jango's ability)
            abilityDamageSource.controller = context.event.lastKnownInformation.controller;
        }

        event.isIndirect = properties.isIndirect;
        event.excessDamageRedirected = !!properties.excessDamageRedirected;
        event.damageSource = abilityDamageSource;

        Contract.assertNotNullLike(properties.amount);
        event.amount = typeof properties.amount === 'function' ? (properties.amount as (Event) => number)(card) : properties.amount;

        if (context.pendingAbilityDamageIncrease > 0 && !properties.ignoreAbilityDamageIncrease) {
            event.amount += context.pendingAbilityDamageIncrease;
        }
    }

    private sourcesMakeDamageUnpreventable(event: any): boolean {
        const damageSource = event.damageSource;
        if (!damageSource) {
            return false;
        }

        const hasUnpreventableEffect = (source: Card | null | undefined) =>
            source?.hasOngoingEffect?.(EffectName.DamageDealtByThisCardIsUnpreventable) ?? false;

        switch (damageSource.type) {
            case DamageSourceType.Attack:
                const attackSource = damageSource as IDamagedOrDefeatedByAttack;
                return attackSource.damageDealtBy.some(hasUnpreventableEffect);
            case DamageSourceType.Ability:
                const abilitySource = damageSource as IDamagedOrDefeatedByAbility;
                return hasUnpreventableEffect(abilitySource.card);
            default:
                Contract.fail(`Unexpected damage source type: ${damageSource.type}`);
        }
    }

    protected override updateEvent(event, card: Card, context: TContext, additionalProperties): void {
        super.updateEvent(event, card, context, additionalProperties);

        if (!card.isBase()) {
            addLastKnownInformationToEvent(event, card);
        }
    }

    public override getCostMessage(context: TContext): [string, any[]] {
        const properties = this.generatePropertiesFromContext(context);

        if (properties.type === DamageType.Ability) {
            return ['dealing {0} damage to {1}', [Helpers.derive(properties.amount, properties.target), this.getTargetMessage(properties.target, context)]];
        }

        return super.getCostMessage(context);
    }

    // TODO: might need to refactor getEffectMessage generally so that it has access to the event, doesn't really work for some of the damage scenarios currently
    public override getEffectMessage(context: TContext, additionalProperties?: Partial<TProperties>): [string, any[]] {
        const properties = this.generatePropertiesFromContext(context, additionalProperties);

        let amountStr = '';
        if ('amount' in properties && typeof properties.amount === 'number') {
            amountStr = `${properties.amount} `;
        }

        let damageTypeStr = '';
        if (properties.type === DamageType.Combat) {
            damageTypeStr = 'combat ';
        } else if ('isIndirect' in properties && properties.isIndirect) {
            damageTypeStr = 'indirect ';
        } else if ('isUnpreventable' in properties && properties.isUnpreventable) {
            damageTypeStr = 'unpreventable ';
        } else if (properties.type === DamageType.Overwhelm) {
            damageTypeStr = 'overwhelm ';
        }

        return [`deal ${amountStr}${damageTypeStr}damage to {0}`, [this.getTargetMessage(properties.target, context)]];
    }
}
