import type { IAbilityHelper } from '../../../AbilityHelper';
import type { IUpgradeAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { UpgradeCard } from '../../../core/card/UpgradeCard';
import { PhaseName, Trait } from '../../../core/Constants';

// LKI migration, temporary: this card creates a delayed effect, which runs in a later action (SC-20), so the
// codemod skips it and its reads of cards stay on the live card. Phase 4 migrates them by hand
// (long-term-project-docs/lki-migration-guide.md, "Files the codemod skips").
// Final form, roughly: each read goes through the getter: `cardStates.getLastKnownProperties(card)` for the card as it was when the effect was created, `cardStates.getCurrentProperties(card)` for the card as it is when the effect runs; phase 4 decides which for each read (SC-20).
export default class Jetpack extends UpgradeCard {
    protected override getImplementationId () {
        return {
            id: '6117103324',
            internalName: 'jetpack',
        };
    }

    public override setupCardAbilities(registrar: IUpgradeAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.setAttachCondition((context) => !context.attachTarget.hasSomeTrait(Trait.Vehicle));

        registrar.addWhenPlayedAbility({
            title: 'Give a Shield token to attached unit. At the start of the regroup phase, defeat that token.',
            immediateEffect: AbilityHelper.immediateEffects.sequential([
                AbilityHelper.immediateEffects.giveShield((context) => ({
                    target: context.source.parentCard,
                    highPriorityRemoval: true
                })),
                AbilityHelper.immediateEffects.simultaneous((context) =>
                    context.resolvedEvents[0]?.generatedTokens?.map((token) =>
                        AbilityHelper.immediateEffects.delayedCardEffect({
                            title: 'Defeat the Jetpack Shield token',
                            when: {
                                onPhaseStarted: (context) => context.phase === PhaseName.Regroup
                            },
                            immediateEffect: AbilityHelper.immediateEffects.defeat(),
                            target: token
                        })
                    ) ?? []
                )
            ])
        });
    }
}
