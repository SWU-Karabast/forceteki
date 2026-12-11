// hand fix, input line 52: `getTriggeredAbilities().some((ability) => ability.isWhenDefeated)` became `hasWhenDefeatedAbility()`, which answers as `getWhenDefeatedAbilities()` does: they differ for a combined When Played/When Defeated ability while an effect removes When Defeated abilities, so check the card
// hand fix, input line 60: `getTriggeredAbilities().some((ability) => ability.isWhenDefeated)` became `hasWhenDefeatedAbility()`, which answers as `getWhenDefeatedAbilities()` does: they differ for a combined When Played/When Defeated ability while an effect removes When Defeated abilities, so check the card
// The lists of a candidate's abilities, in the shapes card code tests them, become the view's questions: whether it
// has a When Defeated ability (Chimaera's shape), a When Played ability (Fire Across the Galaxy's), or no ability at
// all (Rex's four tests). `getTriggeredAbilities().some((ability) => ability.isWhenDefeated)` (Krennic's) becomes
// `hasWhenDefeatedAbility()` too, and is listed for a check: the two can differ for a combined ability.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../core/card/NonLeaderUnitCard';
import { RelativePlayer, Trait, WildcardCardType, WildcardZoneName } from '../../core/Constants';

export default class SwitchAbilities extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return { id: 'fixture-switch-abilities', internalName: 'fixture-switch-abilities' };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addWhenPlayedAbility({
            title: 'Use a When Defeated ability on another unit',
            optional: true,
            targetResolver: {
                controller: RelativePlayer.Self,
                cardTypeFilter: WildcardCardType.Unit,
                zoneFilter: WildcardZoneName.AnyArena,
                otherThan: (context) => context.source,
                cardCondition: (currentCard) => currentCard.hasWhenDefeatedAbility(),
                immediateEffect: AbilityHelper.immediateEffects.useWhenDefeatedAbility()
            }
        });

        registrar.addOnAttackAbility({
            title: 'Exhaust a Spectre unit with a When Played ability',
            targetResolver: {
                cardTypeFilter: WildcardCardType.Unit,
                cardCondition: (currentCard) => currentCard.hasSomeTrait(Trait.Spectre) && currentCard.hasWhenPlayedAbility(),
                immediateEffect: AbilityHelper.immediateEffects.exhaust()
            }
        });

        registrar.addConstantAbility({
            title: 'Friendly units with no abilities get +1/+1',
            targetController: RelativePlayer.Self,
            matchTarget: (currentCard) =>
                currentCard.isUnit() &&
                !currentCard.hasAnyAbility(),
            ongoingEffect: AbilityHelper.ongoingEffects.modifyStats({ power: 1, hp: 1 })
        });

        registrar.addConstantAbility({
            title: 'Friendly units with a When Defeated ability get +1/+0',
            targetController: RelativePlayer.Self,
            matchTarget: (currentCard) => currentCard.hasWhenDefeatedAbility(),
            ongoingEffect: AbilityHelper.ongoingEffects.modifyStats({ power: 1, hp: 0 })
        });

        registrar.addWhenDefeatedAbility({
            title: 'Give a Shield token to a unit with a When Defeated ability',
            targetResolver: {
                cardTypeFilter: WildcardCardType.Unit,
                cardCondition: (currentCard) => currentCard.isUnit() && currentCard.hasWhenDefeatedAbility(),
                immediateEffect: AbilityHelper.immediateEffects.giveShield()
            }
        });
    }
}
