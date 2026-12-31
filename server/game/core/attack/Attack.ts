import type { Game } from '../Game';
import type { Card } from '../card/Card';
import { Contract } from '../utils/Contract';
import { AbilityRestriction, EffectName, KeywordName } from '../Constants';
import type { IAttackableCard } from '../card/CardInterfaces';
import type { IUnitCard } from '../card/propertyMixins/UnitProperties';
import type { Player } from '../Player';
import type { AbilityContext } from '../ability/AbilityContext';

export enum RelativeDamageTiming {
    AttackerBeforeDefender = 'attackerBeforeDefender',
    DefenderBeforeAttacker = 'defenderBeforeAttacker',
    Simultaneous = 'simultaneous',
    Conflict = 'conflict'
}

export class Attack {
    private readonly game: Game;
    public readonly attackingPlayer: Player;
    public readonly id: number;
    public readonly isAmbush: boolean;
    public readonly targetInPlayMap = new Map<IAttackableCard, number>();

    private _attacker: IUnitCard;
    private _attackerInPlayId: number;
    private attackerCombatDamageOverride?: (attack: Attack, context: AbilityContext) => number;
    private unitControllersChanged = new Set<IAttackableCard>();
    private targets: IAttackableCard[];
    private defendingPlayer: Player;

    public previousAttack: Attack;

    public constructor(
        game: Game,
        attacker: IUnitCard,
        targets: IAttackableCard[],
        isAmbush: boolean = false,
        attackerCombatDamageOverride?: (attack: Attack, context: AbilityContext) => number,
    ) {
        Contract.assertTrue(attacker.isInPlay(), `Attempting to construct an Attack but designated attacker ${attacker.internalName} is not in play`);

        const notInPlayTargets = targets.filter((target) => !target.isBase() && !target.isInPlay());
        Contract.assertTrue(notInPlayTargets.length === 0, `Attempting to construct an Attack but the following targets are not in play: ${notInPlayTargets.map((target) => target.internalName).join(', ')}`);

        this.id = game.getNextAttackId();

        this.game = game;
        this._attacker = attacker;
        this.attackingPlayer = attacker.controller;
        this.targets = targets;
        this.defendingPlayer = targets[0].controller;
        this.targetInPlayMap = new Map(targets.filter((target) => target.isUnit()).map((target) => [target, target.inPlayId]));
        this.attackerCombatDamageOverride = attackerCombatDamageOverride;

        // we grab the in-play IDs of the attacker and defender cards in case other abilities need to refer back to them later.
        // e.g., to check if the defender was defeated
        this._attackerInPlayId = attacker.inPlayId;

        this.isAmbush = isAmbush;
    }

    // LKI migration, temporary: the attacker is the live Card: card code compares it with context.source, so it
    // converts at D-40's flip with the other channels.
    // The flip makes it a reference to the copy that attacked, rebound only when the attacker is replaced (long-term-project-docs/lki-migration-guide.md, "Coming next").
    // Final form, roughly: `public get attacker(): ICardReference { return this._attacker; }`, written as `this._attacker = exposeCard(attacker)` in the constructor and in the renamed replace mutator.
    public get attacker(): IUnitCard {
        return this._attacker;
    }

    public get attackerInPlayId(): number {
        return this._attackerInPlayId;
    }

    /**
     * Makes `newAttacker` the attacker for the rest of this attack. The previous attacker stops being part of
     * the attack; if it is still in play it stays where it is. Anything tied to the previous attacker's
     * declaration (such as a combat damage override from the ability that initiated the attack) is dropped.
     */
    public replaceAttacker(newAttacker: IUnitCard): void {
        Contract.assertTrue(newAttacker.isInPlay(), `Attempting to replace the attacker with ${newAttacker.internalName} but it is not in play`);
        Contract.assertFalse(newAttacker === this._attacker, `${newAttacker.internalName} is already the attacker`);
        Contract.assertFalse(this.targets.includes(newAttacker), `Attempting to replace the attacker with ${newAttacker.internalName} but it is a target of the attack`);
        Contract.assertTrue(
            newAttacker.controller === this.attackingPlayer,
            `Attempting to replace the attacker with ${newAttacker.internalName} but it is not controlled by the attacking player`
        );

        const previousAttacker = this._attacker;
        if (previousAttacker.isInPlay() && previousAttacker.activeAttack === this) {
            previousAttacker.unsetActiveAttack();
        }
        this.unitControllersChanged.delete(previousAttacker);

        this._attacker = newAttacker;
        this._attackerInPlayId = newAttacker.inPlayId;
        this.attackerCombatDamageOverride = undefined;

        newAttacker.setActiveAttack(this);
    }

    public getAttackerCombatDamage(context: AbilityContext): number | null {
        if (this.attacker.hasRestriction(AbilityRestriction.DealCombatDamage)) {
            return null;
        }

        const attackDamage = this.attackerCombatDamageOverride
            ? this.attackerCombatDamageOverride(this, context)
            : this.getUnitPower(this.attacker);

        Contract.assertNonNegative(attackDamage, `Attacker combat damage cannot be negative: ${attackDamage}`);

        return attackDamage;
    }

    public unitChangedController(unit: IAttackableCard): void {
        Contract.assertTrue(
            unit === this.attacker || this.targets.includes(unit),
            `Attempting to register attack controller change for unit ${unit.internalName} that is not part of the attack`
        );
        this.unitControllersChanged.add(unit);
    }

    public getDefendingPlayer(): Player {
        return this.defendingPlayer;
    }

    // LKI migration, temporary: the defenders are live Cards: they convert at D-40's flip with the other channels.
    // The flip makes them references to the copies declared (long-term-project-docs/lki-migration-guide.md, "Coming next").
    // Final form, roughly: `public getSingleTarget(): ICardReference`, over `this.targets = exposeCard(targets)` from the constructor.
    public getSingleTarget(): IAttackableCard {
        Contract.assertTrue(this.targets.length === 1, `Expected one target but there are multiple (${this.targets.length})`);
        return this.targets[0];
    }

    // LKI migration, temporary: the defenders are live Cards: they convert at D-40's flip with the other channels.
    // The flip makes them references to the copies declared (long-term-project-docs/lki-migration-guide.md, "Coming next").
    // Final form, roughly: `public getAllTargets(): ICardReference[]`, over `this.targets = exposeCard(targets)` from the constructor.
    public getAllTargets(): IAttackableCard[] {
        return this.targets;
    }

    // LKI migration, temporary: the condition gets the live unit, and a target counts while it is in play in any
    // copy: present channels hand out cards until D-40's present switch.
    // The present switch hands it a current view, and the flip has it test the declared copy, isTargetStillInPlay (long-term-project-docs/lki-migration-guide.md, "Coming next").
    // Final form, roughly: `public targetIsUnit(condition: (unitCurrent: ICurrentUnitInPlayProperties) => boolean = () => true, allowMultipleMatches: boolean = false): boolean`, its loop testing `this.isTargetStillInPlay(target)` and calling `condition(viewOf(cardOf(target)))`.
    public targetIsUnit(condition: (card: IUnitCard) => boolean = () => true, allowMultipleMatches: boolean = false): boolean {
        const matchingUnits = [];

        for (const target of this.targets) {
            if (!target.isUnit()) {
                continue;
            }
            if (!target.isInPlay()) {
                continue;
            }
            if (condition(target)) {
                matchingUnits.push(target);
            }
        }

        if (!allowMultipleMatches) {
            Contract.assertFalse(this.targets.length > 1, 'Expected at most one target');
        }
        return matchingUnits.length > 0;
    }


    /**
     * Get the total combat damage dealt to the attacker by the given targets (all targets by default).
     */
    public getTargetCombatDamage(
        _context: AbilityContext,
        targets: IAttackableCard[] = this.targets
    ): number {
        // If we ever need to override the combat damage for the defender, we can follow the same pattern as attackerCombatDamageOverride
        return targets.reduce((totalDamage: number, target: IAttackableCard): number => {
            if (target.isBase() || target.hasRestriction(AbilityRestriction.DealCombatDamage)) {
                return totalDamage;
            }
            return totalDamage + this.getUnitPower(target);
        }, 0);
    }

    public hasOverwhelm(): boolean {
        return this.attacker.hasSomeKeyword(KeywordName.Overwhelm);
    }

    public attackerDealsCombatDamageFirst(): boolean {
        return this.attacker.hasOngoingEffect(EffectName.DealsCombatDamageFirst);
    }

    /**
     * Determines when the given target deals its combat damage relative to the attacker, based on the
     * "deals combat damage first / last" effects on both units. Returns {@link RelativeDamageTiming.Conflict}
     * if one effect has the attacker deal damage first and another has the target deal damage first, in which
     * case the active player chooses the order.
     */
    public getRelativeDamageTiming(attackTarget: IAttackableCard): RelativeDamageTiming {
        Contract.assertTrue(this.targets.includes(attackTarget), `${attackTarget.internalName} is not a target of this attack`);

        if (attackTarget.isBase()) {
            return RelativeDamageTiming.Simultaneous;
        }

        const attackerDealsFirst =
            this.attacker.hasOngoingEffect(EffectName.DealsCombatDamageFirst) ||
            attackTarget.hasOngoingEffect(EffectName.DealsCombatDamageLast);

        const targetDealsFirst =
            attackTarget.hasOngoingEffect(EffectName.DealsCombatDamageFirst) ||
            this.attacker.hasOngoingEffect(EffectName.DealsCombatDamageLast);

        if (attackerDealsFirst && targetDealsFirst) {
            return RelativeDamageTiming.Conflict;
        }
        if (attackerDealsFirst) {
            return RelativeDamageTiming.AttackerBeforeDefender;
        }
        if (targetDealsFirst) {
            return RelativeDamageTiming.DefenderBeforeAttacker;
        }
        return RelativeDamageTiming.Simultaneous;
    }

    // LKI migration, temporary: the defenders are live Cards: they convert at D-40's flip with the other channels.
    // The flip makes them references to the copies declared (long-term-project-docs/lki-migration-guide.md, "Coming next").
    // Final form, roughly: `public getLegalTargets(): ICardReference[]`, over `this.targets = exposeCard(targets)` from the constructor.
    public getLegalTargets(): IAttackableCard[] {
        if (!this.isAttackerLegal()) {
            return [];
        }

        // filter out any defenders that have changed controllers
        return this.targets.filter((target) => !this.unitControllersChanged.has(target));
    }

    public isAttackerLegal(): boolean {
        return this.attacker.isInPlay() && !this.unitControllersChanged.has(this.attacker);
    }

    public isTargetStillInPlay(target: IAttackableCard): boolean {
        return target.isBase() || (
            target.isInPlay() &&
            // If inPlayId has changed, the target has left and re-entered play
            this.targetInPlayMap.get(target) === target.inPlayId
        );
    }

    public isInvolved(card: Card): boolean {
        return (
            ([this.attacker as Card, this.targets as Card[]].includes(card))
        );
    }

    private getUnitPower(involvedUnit: IUnitCard): number {
        Contract.assertTrue(involvedUnit.isInPlay(), `Unit ${involvedUnit.title} zone is ${involvedUnit.zoneName}, cannot participate in combat`);

        return involvedUnit.getPower();
    }
}
