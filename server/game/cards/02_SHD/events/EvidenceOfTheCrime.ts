import type { IAbilityHelper } from '../../../AbilityHelper';
import { EventCard } from '../../../core/card/EventCard';
import type { IEventAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { RelativePlayer, WildcardCardType, WildcardRelativePlayer } from '../../../core/Constants';
import type { ICardStateGetter } from '../../../core/lki/CardStateGetter';

export default class EvidenceOfTheCrime extends EventCard {
    protected override getImplementationId() {
        return {
            id: '6452159858',
            internalName: 'evidence-of-the-crime',
        };
    }

    public override setupCardAbilities(registrar: IEventAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.setEventAbility({
            title: 'Take control of an upgrade that costs 3 or less and attach it to an eligible unit of your choice',
            targetResolvers: {
                upgrade: {
                    activePromptTitle: 'Choose an upgrade to take control of',
                    controller: WildcardRelativePlayer.Any,
                    cardTypeFilter: WildcardCardType.Upgrade,
                    cardCondition: (card) =>
                        card.isUpgrade() &&
                        // Requiring the upgrade to be on a unit is not technically correct, but we don't have
                        // a bare TakeControlOfUpgradeSystem, for the case where the upgrade is on a base
                        // https://github.com/SWU-Karabast/forceteki/issues/2656
                        cardStates.getLastKnownProperties(card.parentCard).isUnit() &&
                        card.hasCost() &&
                        card.cost <= 3,
                },
                unit: {
                    dependsOn: 'upgrade',
                    activePromptTitle: 'Choose a unit to attach the upgrade to',
                    controller: WildcardRelativePlayer.Any,
                    // LKI migration, temporary: `context.targets.upgrade.isUpgrade()` stays on the live card: the codemod cannot tell that `context.targets.upgrade` is a card.
                    // D-40 moves it onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
                    // Final form, roughly: `cardStates.getLastKnownProperties(context.targets.upgrade).isUpgrade()`.
                    // LKI migration, temporary: `context.targets.upgrade.canAttach()` stays on the live card: the views do not have it.
                    // D-40 gives it a member or a getter call before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
                    // Final form, roughly: `cardStates.getCurrentProperties(context.targets.upgrade).canAttach(cardCurrent, context, context.player)`.
                    cardCondition: (card, context) => context.targets.upgrade.isUpgrade() && context.targets.upgrade.canAttach(card, context, context.player),
                    immediateEffect: AbilityHelper.immediateEffects.attachUpgrade((context) => ({
                        newController: RelativePlayer.Self,
                        upgrade: context.targets.upgrade,
                        target: context.targets.unit,
                    }))
                }
            }
        });
    }
}
