// `target?.title` keeps its `?.` on a local that is only made when the target is there. The body that declares the
// local becomes a block, and a whole-line comment in it moves one level in with the code around it.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { IEventAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import { EventCard } from '../../core/card/EventCard';
import { RelativePlayer, ZoneName } from '../../core/Constants';
import type { ICardStateGetter } from '../../core/lki/CardStateGetter';

export default class OptionalTarget extends EventCard {
    protected override getImplementationId() {
        return { id: 'fixture-optional-target', internalName: 'fixture-optional-target' };
    }

    public override setupCardAbilities(registrar: IEventAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.setEventAbility({
            title: 'Return a unit from your discard pile to your hand. Then you may play it',
            targetResolver: {
                controller: RelativePlayer.Self,
                zoneFilter: ZoneName.Discard,
                immediateEffect: AbilityHelper.immediateEffects.returnToHand()
            },
            then: (thenContext) => {
                const targetCardLki = thenContext.target ? cardStates.getLastKnownProperties(thenContext.target) : undefined;
                return {
                    // the player may decline the draw
                    title: `Draw a card for returning ${targetCardLki?.title}`,
                    optional: true,
                    immediateEffect: AbilityHelper.immediateEffects.draw()
                };
            }
        });
    }
}
