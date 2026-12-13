import type { IAbilityHelper } from '../../../AbilityHelper';
import type { AbilityContext } from '../../../core/ability/AbilityContext';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import { WildcardCardType } from '../../../core/Constants';

export default class AdmiralAckbarBrilliantStrategist extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: '0827076106',
            internalName: 'admiral-ackbar#brilliant-strategist'
        };
    }

    /**
     * Determines the number of units in the ability's target unit arena.
     * @param context The context from the ability.
     * @returns The number of units in target units arena.
     */
    private getDamageFromContext(context: AbilityContext): number {
        // LKI migration, temporary: `context.target.zoneName` stays on the live card: the rewrite does not compile here.
        // D-40 moves it onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
        // Final form, roughly: `cardStates.getCurrentProperties(context.target).zoneName`.
        const arenaName = context.target.zoneName;
        const arena = context.player.getArenaUnits({ arena: arenaName });
        return arena.length;
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addWhenPlayedAbility({
            title: 'Deal damage to a unit equal to the number of units your control in its arena.',
            optional: true,
            targetResolver: {
                cardTypeFilter: WildcardCardType.Unit,
                immediateEffect: AbilityHelper.immediateEffects.damage((context) => ({ amount: this.getDamageFromContext(context) })),
            },
        });
    }
}
