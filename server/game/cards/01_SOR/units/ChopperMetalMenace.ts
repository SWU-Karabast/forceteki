import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import { KeywordName, Trait } from '../../../core/Constants';
import { TextHelper } from '../../../core/utils/TextHelper';
import type { ICardStateGetter } from '../../../core/lki/CardStateGetter';

export default class ChopperMetalMenace extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: '6208347478',
            internalName: 'chopper#metal-menace'
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addOnAttackAbility({
            title: 'Discard a card from the defending player\'s deck. If the card is an event, exhaust a resource that player controls.',
            immediateEffect: AbilityHelper.immediateEffects.sequential([
                AbilityHelper.immediateEffects.discardFromDeck((context) => ({
                    amount: 1,
                    target: cardStates.getCurrentProperties(context.source).activeAttack.getDefendingPlayer(),
                })),
                AbilityHelper.immediateEffects.conditional((context) => ({
                    // There will be one event for the discard system overall plus one per card, so we need to ensure at least two exist
                    // LKI migration, temporary: `context.events[0].card.isEvent()` stays on the live card: the codemod cannot tell that `context.events[0].card` is a card.
                    // D-40 moves it onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
                    // Final form, roughly: `cardStates.getLastKnownProperties(context.events[0].card).isEvent()`.
                    condition: context.events.length < 2 ? false : context.events[0].card.isEvent(),
                    onTrue: AbilityHelper.immediateEffects.exhaustResources({ amount: 1, target: cardStates.getCurrentProperties(context.source).activeAttack.getDefendingPlayer() }),
                }))
            ])
        });

        registrar.addConstantAbility({
            title: `While you control another ${TextHelper.Trait.Spectre} unit, Chopper gains ${TextHelper.Raid(1)}`,
            condition: (context) => context.player.hasSomeArenaUnit({ otherThan: context.source, trait: Trait.Spectre }),
            ongoingEffect: AbilityHelper.ongoingEffects.gainKeyword({ keyword: KeywordName.Raid, amount: 1 })
        });
    }
}
