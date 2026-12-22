import type { IAbilityHelper } from '../../../AbilityHelper';
import { EventCard } from '../../../core/card/EventCard';
import type { IEventAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { Aspect, WildcardCardType } from '../../../core/Constants';
import { TextHelper } from '../../../core/utils/TextHelper';

export default class Bamboozle extends EventCard {
    protected override getImplementationId() {
        return {
            id: '9644107128',
            internalName: 'bamboozle',
        };
    }

    public override setupCardAbilities(registrar: IEventAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.setEventAbility({
            title: 'Exhaust a unit and return each upgrade on it to its owner\'s hand',
            cannotTargetFirst: true,
            targetResolver: {
                cardTypeFilter: WildcardCardType.Unit,
                immediateEffect: AbilityHelper.immediateEffects.simultaneous([
                    AbilityHelper.immediateEffects.exhaust(),
                    AbilityHelper.immediateEffects.returnToHand((context) => ({
                        // LKI migration, temporary: `context.target.upgrades` stays on the live card: it is handed to a system, which takes cards.
                        // D-40 lets systems take a reference and moves it onto the view (long-term-project-docs/lki-migration-guide.md, "Card-valued members used as cards").
                        // Final form, roughly: `cardStates.getLastKnownProperties(context.target).asUnit().asInPlay().upgrades`.
                        target: context.target.upgrades
                    }))
                ])
            }
        });

        registrar.addAlternatePlayCost({
            title: `Play Bamboozle by discarding a ${TextHelper.Cunning} card`,
            cost: AbilityHelper.costs.discardCardFromOwnHand({
                excludeSelf: true,
                cardCondition: (card) => card.hasSomeAspect(Aspect.Cunning)
            })
        });
    }
}
