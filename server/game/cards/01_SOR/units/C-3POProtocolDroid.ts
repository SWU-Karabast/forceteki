import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import { RelativePlayer, TargetMode } from '../../../core/Constants';

export default class C3POProtocolDroid extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: '8009713136',
            internalName: 'c3po#protocol-droid',
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addTriggeredAbility({
            title: 'Choose a number',
            when: {
                whenPlayed: true,
                onAttack: true,
            },
            targetResolver: {
                mode: TargetMode.ChooseNumber,
                min: 0,
                max: 20,
                condition: (context) => context.player.drawDeck.length > 0   // skip ability if deck is empty
            },
            then: (thenContext) => ({
                title: 'Look at the top card of your deck',
                thenCondition: (context) => context.player.drawDeck.length > 0,   // skip ability if deck is empty
                immediateEffect: AbilityHelper.immediateEffects.conditional((context) => {
                    const topCardOfDeck = context.player.getTopCardOfDeck();
                    return {
                        // LKI migration, temporary: `topCardOfDeck?.printedCost` stays on the live card: the rewrite cannot keep its optional chaining.
                        // D-40 moves it onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
                        // Final form, roughly: `topCardOfDeckCurrent?.asCosted().printedCost`.
                        condition: parseInt(thenContext.select) === topCardOfDeck?.printedCost,
                        onTrue: AbilityHelper.immediateEffects.lookAtAndChooseOption({
                            target: topCardOfDeck,
                            perCardButtons: [
                                {
                                    text: 'Reveal and Draw',
                                    arg: 'reveal-draw',
                                    immediateEffect: AbilityHelper.immediateEffects.revealAndDraw({
                                        useDisplayPrompt: true,
                                        promptedPlayer: RelativePlayer.Opponent
                                    })
                                },
                                {
                                    text: 'Leave on Top',
                                    arg: 'leave',
                                    immediateEffect: AbilityHelper.immediateEffects.noAction()
                                }
                            ]
                        }),
                        onFalse: AbilityHelper.immediateEffects.lookAt({
                            target: topCardOfDeck,
                            useDisplayPrompt: true
                        })
                    };
                })
            })
        });
    }
}
