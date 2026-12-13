import type { IAbilityHelper } from '../../../AbilityHelper';
import type { ILeaderUnitAbilityRegistrar, ILeaderUnitLeaderSideAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { LeaderUnitCard } from '../../../core/card/LeaderUnitCard';
import { WildcardCardType } from '../../../core/Constants';
import type { ICardStateGetter } from '../../../core/lki/CardStateGetter';

export default class FinnThisIsARescue extends LeaderUnitCard {
    protected override getImplementationId () {
        return {
            id: '9596662994',
            internalName: 'finn#this-is-a-rescue',
        };
    }

    protected override setupLeaderSideAbilities(registrar: ILeaderUnitLeaderSideAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addActionAbility({
            title: 'Defeat a friendly upgrade on a unit. If you do, give a Shield token to that unit',
            cost: AbilityHelper.costs.exhaustSelf(),
            targetResolver: {
                cardTypeFilter: WildcardCardType.Upgrade,
                cardCondition: (card, context) =>
                    card.isUpgrade() &&
                    cardStates.getLastKnownProperties(card.parentCard).isUnit() &&
                    card.controller === context.player,
                immediateEffect: AbilityHelper.immediateEffects.defeat(),
            },
            ifYouDo: (ifYouDoContext) => ({
                title: 'Give a Shield token to that unit',
                immediateEffect: AbilityHelper.immediateEffects.giveShield({
                    // LKI migration, temporary: `ifYouDoContext.events[0].lastKnownInformation.parentCard` reads the legacy last-known information, which the getter replaces.
                    // Phase 4 reads it through the getter instead (long-term-project-docs/lki-migration-guide.md, "The legacy last-known information").
                    // Final form, roughly: `cardStates.getLastKnownProperties(ifYouDoContext.events[0].card).asUpgrade().asInPlay().parentCard`.
                    target: ifYouDoContext.events[0].lastKnownInformation.parentCard
                }),
            })
        });
    }

    protected override setupLeaderUnitSideAbilities(registrar: ILeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addOnAttackAbility({
            title: 'Defeat a friendly upgrade on a unit. If you do, give a Shield token to that unit',
            optional: true,
            targetResolver: {
                cardTypeFilter: WildcardCardType.Upgrade,
                cardCondition: (card, context) =>
                    card.isUpgrade() &&
                    cardStates.getLastKnownProperties(card.parentCard).isUnit() &&
                    card.controller === context.player,
                immediateEffect: AbilityHelper.immediateEffects.defeat(),
            },
            ifYouDo: (ifYouDoContext) => ({
                title: 'Give a Shield token to that unit',
                immediateEffect: AbilityHelper.immediateEffects.giveShield({
                    // LKI migration, temporary: `ifYouDoContext.events[0].lastKnownInformation.parentCard` reads the legacy last-known information, which the getter replaces.
                    // Phase 4 reads it through the getter instead (long-term-project-docs/lki-migration-guide.md, "The legacy last-known information").
                    // Final form, roughly: `cardStates.getLastKnownProperties(ifYouDoContext.events[0].card).asUpgrade().asInPlay().parentCard`.
                    target: ifYouDoContext.events[0].lastKnownInformation.parentCard
                }),
            })
        });
    }
}
