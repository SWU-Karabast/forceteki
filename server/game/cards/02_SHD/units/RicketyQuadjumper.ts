import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';

export default class RicketyQuadjumper extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: '7291903225',
            internalName: 'rickety-quadjumper'
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addOnAttackAbility({
            title: 'Reveal a card. If it\'s not a unit, give an Experience token to another unit',
            optional: true,
            immediateEffect: AbilityHelper.immediateEffects.reveal((context) => ({
                target: context.player.getTopCardOfDeck(),
                useDisplayPrompt: true
            })),
            ifYouDo: (ifYouDoContext) => ({
                title: 'Give an Experience token to another unit',
                // LKI migration, temporary: `ifYouDoContext.events[0].cards[0].isUnit()` stays on the live card: the codemod cannot tell that `ifYouDoContext.events[0].cards[0]` is a card.
                // D-40 moves it onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
                // Final form, roughly: `cardStates.getLastKnownProperties(ifYouDoContext.events[0].cards[0]).isUnit()`.
                ifYouDoCondition: () => !ifYouDoContext.events[0].cards[0].isUnit(),
                targetResolver: {
                    excludeSelf: true,
                    immediateEffect: AbilityHelper.immediateEffects.giveExperience(),
                }
            })
        });
    }
}
