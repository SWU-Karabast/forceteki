import type { IAbilityHelper } from '../../../AbilityHelper';
import type { IEventAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { EventCard } from '../../../core/card/EventCard';
import { Trait, WildcardCardType } from '../../../core/Constants';
import { TextHelper } from '../../../core/utils/TextHelper';
import type { ICardStateGetter } from '../../../core/lki/CardStateGetter';

export default class ForceChoke extends EventCard {
    protected override getImplementationId() {
        return {
            id: '1446471743',
            internalName: 'force-choke',
        };
    }

    public override setupCardAbilities(registrar: IEventAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addDecreaseCostAbility({
            title: `If you control a ${TextHelper.Trait.Force} unit, this costs ${TextHelper.resource(1)} less to play`,
            amount: 1,
            condition: (context) => context.player.isTraitInPlay(Trait.Force)
        });

        registrar.setEventAbility({
            title: 'Deal 5 damage to a non-vehicle unit. That unit\'s controller draws a card.',
            targetResolver: {
                cardTypeFilter: WildcardCardType.Unit,
                cardCondition: (card) => !card.hasSomeTrait(Trait.Vehicle),
                immediateEffect: AbilityHelper.immediateEffects.simultaneous([
                    AbilityHelper.immediateEffects.damage({ amount: 5 }),
                    AbilityHelper.immediateEffects.draw((context) => ({ target: cardStates.getLastKnownProperties(context.target).controller }))
                ])
            }
        });
    }
}
