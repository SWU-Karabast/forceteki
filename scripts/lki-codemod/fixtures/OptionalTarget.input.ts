// `target?.title` keeps its `?.` on a local that is only made when the target is there.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { IEventAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import { EventCard } from '../../core/card/EventCard';
import { RelativePlayer, ZoneName } from '../../core/Constants';

export default class OptionalTarget extends EventCard {
    protected override getImplementationId() {
        return { id: 'fixture-optional-target', internalName: 'fixture-optional-target' };
    }

    public override setupCardAbilities(registrar: IEventAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.setEventAbility({
            title: 'Return a unit from your discard pile to your hand. Then you may play it',
            targetResolver: {
                controller: RelativePlayer.Self,
                zoneFilter: ZoneName.Discard,
                immediateEffect: AbilityHelper.immediateEffects.returnToHand()
            },
            then: (thenContext) => ({
                title: `Draw a card for returning ${thenContext.target?.title}`,
                optional: true,
                immediateEffect: AbilityHelper.immediateEffects.draw()
            })
        });
    }
}
