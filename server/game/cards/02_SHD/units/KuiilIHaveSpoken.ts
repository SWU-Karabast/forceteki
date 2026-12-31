import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';

export default class KuiilIHaveSpoken extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: '5511838014',
            internalName: 'kuiil#i-have-spoken',
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addOnAttackAbility({
            title: 'Discard a card from your deck. If it shares an aspect with your base, return it to your hand',
            immediateEffect: AbilityHelper.immediateEffects.discardFromDeck((context) => ({
                amount: 1,
                target: context.player
            })),
            ifYouDo: (context) => ({
                title: 'If it shares an aspect with your base, return it to your hand',
                ifYouDoCondition: () => this.hasMatchingAspects(context),
                immediateEffect: AbilityHelper.immediateEffects.returnToHand({
                    target: context.events[0].card
                })
            })
        });
    }

    private hasMatchingAspects(context) {
        // LKI migration, temporary: `context.player.base.aspects` and `context.events[0].card.aspects` stay on the live card: the codemod cannot tell that their receivers are cards, since `context` is untyped here.
        // D-40 moves them onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
        // Final form, roughly: `cardStates.getLastKnownProperties(context.player.base).aspects` and `cardStates.getLastKnownProperties(context.events[0].card).aspects`.
        const baseAspects = context.player.base.aspects;
        const discardedCardAspects = context.events[0].card.aspects;

        return baseAspects.some((aspect) => discardedCardAspects.includes(aspect));
    }
}
