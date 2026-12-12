import type { IAbilityHelper } from '../../../AbilityHelper';
import { EnumHelpers } from '../../../core/utils/EnumHelpers';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import { WildcardCardType, WildcardRelativePlayer, WildcardZoneName } from '../../../core/Constants';

export default class SurvivorsGauntlet extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: '1503633301',
            internalName: 'survivors-gauntlet',
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addTriggeredAbility({
            title: 'Attach an upgrade on a unit to another eligible unit controlled by the same player',
            // LKI migration, temporary: `context.targets.chooseUpgrade.title` stays on the live card: the codemod cannot tell that `context.targets.chooseUpgrade` is a card.
            // Phase 4 moves it onto the view by hand (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
            contextTitle: (context) => (context.targets.chooseUpgrade
                ? `Attach ${context.targets.chooseUpgrade.title} to another eligible unit controlled by the same player`
                : 'Attach an upgrade on a unit to another eligible unit controlled by the same player'),
            optional: true,
            when: {
                whenPlayed: true,
                onAttack: true,
            },
            targetResolvers: {
                chooseUpgrade: {
                    cardTypeFilter: WildcardCardType.Upgrade,
                    zoneFilter: WildcardZoneName.AnyArena,
                    controller: WildcardRelativePlayer.Any,
                },
                chooseUnit: {
                    dependsOn: 'chooseUpgrade',
                    cardTypeFilter: WildcardCardType.Unit,
                    zoneFilter: WildcardZoneName.AnyArena,
                    // LKI migration, temporary: `context.targets.chooseUpgrade.parentCard.controller`, `context.targets.chooseUpgrade.isUpgrade()` and `context.targets.chooseUpgrade.parentCard` stay on the live card: the codemod cannot tell that `context.targets.chooseUpgrade` is a card.
                    // `context.targets.chooseUpgrade.canAttach()` stays on the live card: the views do not have it.
                    // Phase 4 migrates them by hand (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
                    controller: (context) => EnumHelpers.asRelativePlayer(context.player, context.targets.chooseUpgrade.parentCard.controller),
                    cardCondition: (card, context) =>
                        context.targets.chooseUpgrade.isUpgrade() &&
                        context.targets.chooseUpgrade.parentCard !== card &&
                        context.targets.chooseUpgrade.canAttach(card, context, context.targets.chooseUpgrade.parentCard.controller),
                    immediateEffect: AbilityHelper.immediateEffects.attachUpgrade((context) => ({
                        upgrade: context.targets.chooseUpgrade,
                        target: context.targets.chooseUnit,
                    })),
                }
            }
        });
    }
}
