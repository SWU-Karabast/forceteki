import type { IAbilityHelper } from '../../../AbilityHelper';
import type { IUpgradeAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { UpgradeCard } from '../../../core/card/UpgradeCard';
import { KeywordName, PhaseName, PlayType, WildcardCardType, ZoneName } from '../../../core/Constants';
import { CostAdjustType } from '../../../core/cost/CostAdjuster';

// LKI migration, temporary: this card creates a delayed effect, which runs in a later action (SC-20), so the
// codemod skips it and its reads of cards stay on the live card. Phase 4 migrates them by hand
// (long-term-project-docs/lki-migration-guide.md, "Files the codemod skips").
// Final form, roughly: each read goes through the getter: `cardStates.getLastKnownProperties(card)` for the card as it was when the effect was created, `cardStates.getCurrentProperties(card)` for the card as it is when the effect runs; phase 4 decides which for each read (SC-20).
export default class UnrefusableOffer extends UpgradeCard {
    protected override getImplementationId() {
        return {
            id: '7270736993',
            internalName: 'unrefusable-offer',
        };
    }

    public override setupCardAbilities(registrar: IUpgradeAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.setAttachCondition((context) => !context.attachTarget.isLeaderUnit());

        registrar.addGainKeywordTargetingAttached({
            keyword: KeywordName.Bounty,
            ability: {
                title: 'Play this unit for free (under your control). It enters play ready. At the start of the regroup phase, defeat it',
                immediateEffect: AbilityHelper.immediateEffects.conditional({
                    condition: (context) => context.source.zone.name === ZoneName.Discard || context.source.zone.name === ZoneName.Capture,
                    onTrue: AbilityHelper.immediateEffects.playCard({
                        entersReady: true,
                        adjustCost: { costAdjustType: CostAdjustType.Free },
                        playType: PlayType.PlayFromOutOfPlay,
                        playAsType: WildcardCardType.Unit,
                    })
                }),
                ifYouDo: (ifYouDoContext) => ({
                    title: 'At the start of the regroup phase, defeat it',
                    ifYouDoCondition: (context) => context.source.isInPlay(),
                    immediateEffect: AbilityHelper.immediateEffects.delayedCardEffect({
                        title: `Defeat ${ifYouDoContext.source.title}`,
                        target: ifYouDoContext.source,
                        when: {
                            onPhaseStarted: (context) => context.phase === PhaseName.Regroup
                        },
                        immediateEffect: AbilityHelper.immediateEffects.defeat()
                    })
                })
            }
        });
    }
}
