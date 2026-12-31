import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import { RelativePlayer, Trait, WildcardCardType, WildcardRelativePlayer } from '../../../core/Constants';
import { TextHelper } from '../../../core/utils/TextHelper';
import type { ICardStateGetter } from '../../../core/lki/CardStateGetter';

export default class PreVizslaPowerHungry extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: '3086868510',
            internalName: 'pre-vizsla#power-hungry'
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addTriggeredAbility({
            title: `Pay the cost of an upgrade attached to another non-${TextHelper.Trait.Vehicle} unit`,
            when: {
                whenPlayed: true,
                onAttack: true,
            },
            optional: true,
            targetResolver: {
                activePromptTitle: 'Choose an upgrade to pay the cost of',
                controller: WildcardRelativePlayer.Any,
                cardTypeFilter: WildcardCardType.Upgrade,
                cardCondition: (card, context) => {
                    if (!card.isUpgrade()) {
                        return false;
                    }
                    const parentCardLki = cardStates.getLastKnownProperties(card.parentCard);
                    return parentCardLki.isUnit() && card.parentCard !== context.source && !parentCardLki.hasSomeTrait(Trait.Vehicle);
                },
                immediateEffect: AbilityHelper.immediateEffects.payCardPrintedCost((context) => ({
                    player: context.player,
                }))
            },
            ifYouDo: (ifYouDoContext) => {
                const targetCardLki = cardStates.getLastKnownProperties(ifYouDoContext.target);
                return {
                    // LKI migration, temporary: `ifYouDoContext.target.canAttach()` stays on the live card: the views do not have it.
                    // D-40 gives it a member or a getter call before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
                    // Final form, roughly: `cardStates.getCurrentProperties(ifYouDoContext.target).canAttach(ifYouDoContext.source, ifYouDoContext, ifYouDoContext.player)`.
                    title: ifYouDoContext.target.canAttach(ifYouDoContext.source, ifYouDoContext, ifYouDoContext.player)
                        ? `Take control of ${targetCardLki.title} and attach it to this unit`
                        : `Defeat ${targetCardLki.title}`,
                    immediateEffect: AbilityHelper.immediateEffects.conditional({
                        // LKI migration, temporary: `ifYouDoContext.target.canAttach()` stays on the live card: the views do not have it.
                        // D-40 gives it a member or a getter call before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
                        // Final form, roughly: `cardStates.getCurrentProperties(ifYouDoContext.target).canAttach(ifYouDoContext.source, ifYouDoContext, ifYouDoContext.player)`.
                        condition: () => ifYouDoContext.target.canAttach(ifYouDoContext.source, ifYouDoContext, ifYouDoContext.player),
                        onTrue: AbilityHelper.immediateEffects.attachUpgrade({
                            newController: RelativePlayer.Self,
                            upgrade: ifYouDoContext.target,
                            target: ifYouDoContext.source,
                        }),
                        onFalse: AbilityHelper.immediateEffects.defeat({ target: ifYouDoContext.target }),
                    })
                };
            },
        });
    }
}