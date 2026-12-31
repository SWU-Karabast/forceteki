import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import { WildcardCardType } from '../../../core/Constants';
import type { ICardStateGetter } from '../../../core/lki/CardStateGetter';

export default class RoseTicoDedicatedToTheCause extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: '5080989992',
            internalName: 'rose-tico#dedicated-to-the-cause'
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addOnAttackAbility({
            title: 'Defeat a Shield token on a friendly unit. If you do, give 2 Experience tokens to that unit.',
            optional: true,
            targetResolver: {
                cardTypeFilter: WildcardCardType.Upgrade,
                cardCondition: (card, context) => card.isShield() && cardStates.getLastKnownProperties(card.parentCard).controller === context.player,
                immediateEffect: AbilityHelper.immediateEffects.defeat(),
            },
            ifYouDo: (ifYouDoContext) => ({
                title: 'Give 2 Experience tokens to that unit',
                immediateEffect: AbilityHelper.immediateEffects.giveExperience({
                    // LKI migration, temporary: `ifYouDoContext.events[0].lastKnownInformation.parentCard` reads the legacy last-known information, which the getter replaces.
                    // Phase 4 reads it through the getter instead (long-term-project-docs/lki-migration-guide.md, "The legacy last-known information").
                    // Final form, roughly: `cardStates.getLastKnownProperties(ifYouDoContext.events[0].card).asUpgrade().asInPlay().parentCard`.
                    target: ifYouDoContext.events[0].lastKnownInformation.parentCard,
                    amount: 2
                })
            })
        });
    }
}
