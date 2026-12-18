import { OngoingEffectValueWrapperBase } from './OngoingEffectValueWrapper';
import { Contract } from '../../utils/Contract';
import type { Card } from '../../card/Card';
import type { FormatMessage } from '../../chat/GameChat';
import { StandardTriggeredAbilityType } from '../../Constants';
import type { ICardWithStandardAbilitySetup } from '../../card/propertyMixins/StandardAbilitySetup';
import type { IUnitAbilityRegistrar, IUnitCard } from '../../card/propertyMixins/UnitProperties';
import type { Game } from '../../Game';
import { Helpers } from '../../utils/Helpers';

import { registerState, stateValue } from '../../GameObjectUtils';

const abilityTypeToRegistrarMethod: Record<StandardTriggeredAbilityType, string> = {
    [StandardTriggeredAbilityType.WhenPlayed]: 'addWhenPlayedAbility',
    [StandardTriggeredAbilityType.WhenPlayedUsingSmuggle]: 'addWhenPlayedAbility',
    [StandardTriggeredAbilityType.WhenDefeated]: 'addWhenDefeatedAbility',
    [StandardTriggeredAbilityType.OnAttack]: 'addOnAttackAbility',
    [StandardTriggeredAbilityType.OnDefense]: 'addOnDefenseAbility',
};

const abilityTypeDisplayName: Record<StandardTriggeredAbilityType, string> = {
    [StandardTriggeredAbilityType.WhenPlayed]: 'When Played',
    [StandardTriggeredAbilityType.WhenPlayedUsingSmuggle]: 'When Played',
    [StandardTriggeredAbilityType.WhenDefeated]: 'When Defeated',
    [StandardTriggeredAbilityType.OnAttack]: 'On Attack',
    [StandardTriggeredAbilityType.OnDefense]: 'On Defense',
};

@registerState()
export class CopyStandardTriggeredAbilitiesEffect extends OngoingEffectValueWrapperBase<ICardWithStandardAbilitySetup<Card>[]> {
    @stateValue() private accessor _preCopyTriggeredAbilityUuidsByTargetCard = new Map<string, string[]>();
    private readonly abilityType: StandardTriggeredAbilityType;

    public constructor(game: Game, sourceUnits: Card | Card[], abilityType: StandardTriggeredAbilityType) {
        const sourceUnitsArray = Helpers.asArray(sourceUnits);

        const effectDescription: FormatMessage = {
            format: `copy the "${abilityTypeDisplayName[abilityType]}" abilities of {0}`,
            args: [sourceUnitsArray]
        };

        for (const sourceUnit of sourceUnitsArray) {
            Contract.assertTrue(sourceUnit.isUnit(), `Only units can have their triggered abilities copied, attempted to copy from ${sourceUnit.internalName}`);
            Contract.assertTrue(sourceUnit.hasStandardAbilitySetup(), `Only units with standard ability setup can have their triggered abilities copied, attempted to copy from ${sourceUnit.internalName}`);
        }

        super(game, sourceUnitsArray as ICardWithStandardAbilitySetup<Card>[], effectDescription);

        this.abilityType = abilityType;
    }

    public override apply(target: IUnitCard): void {
        super.apply(target);

        Contract.assertDoesNotHaveKey(this._preCopyTriggeredAbilityUuidsByTargetCard, target.uuid, `Attempting to copy triggered abilities to ${target.internalName} twice`);

        // Snapshot existing triggered ability UUIDs on the target before copying
        this._preCopyTriggeredAbilityUuidsByTargetCard.set(
            target.uuid,
            target.getPrintedTriggeredAbilities().map((ability) => ability.uuid)
        );

        // Access the target's registrar. Cards using this effect must expose getAbilityRegistrar() publicly
        // (following the same pattern as Clone).
        const realRegistrar = (target as unknown as { getAbilityRegistrar(): IUnitAbilityRegistrar<IUnitCard> }).getAbilityRegistrar();

        // Call each source unit's setupCardAbilities with a filtered registrar, so only the matching
        // triggered abilities get registered on the target. A single snapshot above covers all sources, so
        // unapply cleanly removes every copied ability regardless of how many sources were copied.
        for (const sourceUnit of this.getValue()) {
            const filteredRegistrar = this.createFilteredRegistrar(realRegistrar, sourceUnit);

            // the abilities' code belongs to the source unit, so the getter follows that card's opt-in
            sourceUnit.setupCardAbilities(filteredRegistrar, this.game.abilityHelper, this.game.cardStates.forCard(sourceUnit));
        }
    }

    public override unapply(target: IUnitCard): void {
        super.unapply(target);

        Contract.assertMapHasKey(this._preCopyTriggeredAbilityUuidsByTargetCard, target.uuid, `Attempting to unapply copied triggered abilities from ${target.internalName} but it is not applied`);

        const preCopyUuids = new Set(this._preCopyTriggeredAbilityUuidsByTargetCard.get(target.uuid));
        if (target.canRegisterTriggeredAbilities()) {
            for (const ability of target.getPrintedTriggeredAbilities().filter(
                (ability) => !preCopyUuids.has(ability.uuid)
            )) {
                target.removePrintedTriggeredAbility(ability.uuid);
            }
        }
        this._preCopyTriggeredAbilityUuidsByTargetCard.delete(target.uuid);
    }

    /**
     * Creates a registrar where only the registrar methods related to the configured
     * StandardTriggeredAbilityType pass through. All other methods are no-ops.
     *
     * This handles two registration paths:
     * 1. Shorthand methods (e.g., addWhenPlayedAbility) - passed through directly
     * 2. addTriggeredAbility - intercepted to filter the `when` object so only
     *    matching trigger types are registered (e.g., strips onAttack from a
     *    combined whenPlayed/onAttack ability)
     *
     * Every ability registered through it is marked as gained from `sourceUnit`, so prompts and chat
     * can say which card a copied ability came from when the target copies from more than one unit.
     */
    private createFilteredRegistrar(realRegistrar: IUnitAbilityRegistrar<IUnitCard>, sourceUnit: Card): IUnitAbilityRegistrar<IUnitCard> {
        const noop = (() => null) as any;
        const allowedShorthandMethod = abilityTypeToRegistrarMethod[this.abilityType];
        const matchingTriggerKeys = this.getMatchingTriggerKeys();

        const registrarKeys = Object.keys(realRegistrar) as (keyof typeof realRegistrar)[];
        const filteredEntries = registrarKeys.map((key) => {
            // Allow the shorthand method for this ability type (e.g., addWhenPlayedAbility)
            if (key === allowedShorthandMethod) {
                return [key, (props: any) => (realRegistrar as any)[key]({ ...props, gainAbilitySource: sourceUnit })];
            }

            // Intercept addTriggeredAbility to filter trigger types
            if (key === 'addTriggeredAbility') {
                return [key, (props: any) => {
                    if (!props.when) {
                        return null;
                    }
                    const hasMatch = matchingTriggerKeys.some((triggerKey) => props.when[triggerKey]);
                    if (!hasMatch) {
                        return null;
                    }
                    // Filter the when object to only include matching triggers
                    const filteredWhen: Record<string, any> = {};
                    for (const triggerKey of matchingTriggerKeys) {
                        if (props.when[triggerKey] !== undefined) {
                            filteredWhen[triggerKey] = props.when[triggerKey];
                        }
                    }
                    return (realRegistrar as any).addTriggeredAbility({ ...props, when: filteredWhen, gainAbilitySource: sourceUnit });
                }];
            }

            // Block all other methods
            return [key, noop];
        });

        return Object.fromEntries(filteredEntries) as unknown as IUnitAbilityRegistrar<IUnitCard>;
    }

    /**
     * Returns the trigger key names in the `when` object that correspond to this effect's ability type.
     * WhenPlayed and WhenPlayedUsingSmuggle are treated as the same category.
     */
    private getMatchingTriggerKeys(): string[] {
        switch (this.abilityType) {
            case StandardTriggeredAbilityType.WhenPlayed:
            case StandardTriggeredAbilityType.WhenPlayedUsingSmuggle:
                return ['whenPlayed', 'whenPlayedUsingSmuggle'];
            case StandardTriggeredAbilityType.WhenDefeated:
                return ['whenDefeated'];
            case StandardTriggeredAbilityType.OnAttack:
                return ['onAttack'];
            case StandardTriggeredAbilityType.OnDefense:
                return ['onDefense'];
            default:
                Contract.fail(`Unknown ability type: ${this.abilityType}`);
        }
    }
}
