import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import { ZoneName } from '../../../core/Constants';

export default class GreedoSlowOnTheDraw extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: '0949648290',
            internalName: 'greedo#slow-on-the-draw'
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addWhenDefeatedAbility({
            title: 'Discard a card from your deck. If it\'s not a unit, deal 2 damage to a ground unit.',
            optional: true,
            immediateEffect: AbilityHelper.immediateEffects.discardFromDeck((context) => ({
                amount: 1,
                target: context.player
            })),
            ifYouDo: (context) => ({
                title: 'Deal 2 damage to a ground unit',
                // LKI migration, temporary: `context.events[0].card.isUnit()` stays on the live card: the codemod cannot tell that `context.events[0].card` is a card.
                // D-40 moves it onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
                // Final form, roughly: `cardStates.getLastKnownProperties(context.events[0].card).isUnit()`.
                ifYouDoCondition: () => !context.events[0].card.isUnit(),
                targetResolver: {
                    zoneFilter: ZoneName.GroundArena,
                    immediateEffect: AbilityHelper.immediateEffects.damage({ amount: 2 })
                }
            })
        });
    }
}
