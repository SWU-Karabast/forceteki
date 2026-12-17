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
            // D-40 moves it onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
            // Final form, roughly: `cardStates.getLastKnownProperties(context.targets.chooseUpgrade).title`.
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
                    // LKI migration, temporary: `context.targets.chooseUpgrade.parentCard.controller` stays on the live card: the codemod cannot tell that `context.targets.chooseUpgrade` is a card.
                    // D-40 moves it onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
                    // Final form, roughly: `cardStates.getLastKnownProperties(context.targets.chooseUpgrade).asUpgrade().asInPlay().parentCardController`.
                    controller: (context) => EnumHelpers.asRelativePlayer(context.player, context.targets.chooseUpgrade.parentCard.controller),
                    // LKI migration, temporary: `context.targets.chooseUpgrade.parentCard` stays on the live card: it is compared with cards, which a reference never equals.
                    // D-40's flip compares references instead (long-term-project-docs/lki-migration-guide.md, "Card-valued members used as cards").
                    // Final form, roughly: `cardStates.getLastKnownProperties(context.targets.chooseUpgrade).asUpgrade().asInPlay().parentCard`.
                    // LKI migration, temporary: `context.targets.chooseUpgrade.isUpgrade()` and `context.targets.chooseUpgrade.parentCard.controller` stay on the live card: the codemod cannot tell that `context.targets.chooseUpgrade` is a card.
                    // D-40 moves them onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
                    // Final form, roughly: `cardStates.getLastKnownProperties(context.targets.chooseUpgrade).isUpgrade()` and `cardStates.getLastKnownProperties(context.targets.chooseUpgrade).asUpgrade().asInPlay().parentCardController`.
                    // LKI migration, temporary: `context.targets.chooseUpgrade.canAttach()` stays on the live card: the views do not have it.
                    // D-40 gives it a member or a getter call before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
                    // Final form, roughly: `cardStates.getCurrentProperties(context.targets.chooseUpgrade).canAttach(cardCurrent, context, cardStates.getLastKnownProperties(context.targets.chooseUpgrade).asUpgrade().asInPlay().parentCardController)`.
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
