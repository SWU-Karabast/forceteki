// A card-valued member whose value is only read in turn goes through the view, and each read of its value goes
// through the getter, since the view gives a reference, which has no members of its own: the element of a callback
// over it and a filter's length (General Grievous's shape). No guard has to stay on the live card for it. On a
// candidate, which is read directly, the member stays as it is, but the card it gives is not a candidate, so reads of
// it go through the getter too: a member read through it (Rose Tico's shape) and the element of a callback over it
// (Poe Dameron's).
import type { IAbilityHelper } from '../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../core/card/NonLeaderUnitCard';
import { Trait, WildcardCardType } from '../../core/Constants';
import type { ICardStateGetter } from '../../core/lki/CardStateGetter';

export default class CardValuedReadThrough extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return { id: 'fixture-card-valued-read-through', internalName: 'fixture-card-valued-read-through' };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addOnAttackAbility({
            title: 'Defeat a Shield token on a friendly unit',
            optional: true,
            targetResolver: {
                cardTypeFilter: WildcardCardType.Upgrade,
                cardCondition: (card, context) => card.isShield() && cardStates.getLastKnownProperties(card.parentCard).controller === context.player,
                immediateEffect: AbilityHelper.immediateEffects.defeat()
            }
        });

        registrar.addWhenPlayedAbility({
            title: 'Give an Experience token to a unit with no Pilot on it',
            targetResolver: {
                cardTypeFilter: WildcardCardType.Unit,
                cardCondition: (card) => card.isUnit() && !card.upgrades.some((upgrade) => cardStates.getLastKnownProperties(upgrade).hasSomeTrait(Trait.Pilot)),
                immediateEffect: AbilityHelper.immediateEffects.giveExperience()
            }
        });

        registrar.addOnAttackAbility({
            title: 'Deal 2 damage to each enemy base if this unit has 2 or more Lightsaber upgrades',
            immediateEffect: AbilityHelper.immediateEffects.conditional({
                condition: (context) => {
                    const lastKnownSource = cardStates.getLastKnownProperties(context.source);
                    return lastKnownSource.asUnit().asInPlay().upgrades.filter((upgrade) => cardStates.getLastKnownProperties(upgrade).hasSomeTrait(Trait.Lightsaber)).length >= 2;
                },
                onTrue: AbilityHelper.immediateEffects.damage((context) => ({ amount: 2, target: context.player.opponent.base }))
            })
        });
    }
}
