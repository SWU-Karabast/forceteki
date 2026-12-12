// A receiver in parentheses, as a cast is written, is given to the getter without them: the call's own take their
// place, so `(context.target as IUnitCard).capturedUnits` reads `getLastKnownProperties(context.target as IUnitCard)`.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { IEventAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import { EventCard } from '../../core/card/EventCard';
import type { IUnitCard } from '../../core/card/propertyMixins/UnitProperties';
import { WildcardCardType } from '../../core/Constants';
import type { ICardStateGetter } from '../../core/lki/CardStateGetter';

export default class CastReceiver extends EventCard {
    protected override getImplementationId() {
        return { id: 'fixture-cast-receiver', internalName: 'fixture-cast-receiver' };
    }

    public override setupCardAbilities(registrar: IEventAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.setEventAbility({
            title: 'Deal 3 damage to a unit. If that unit is guarding any captured cards, deal 6 damage instead',
            targetResolver: {
                cardTypeFilter: WildcardCardType.Unit,
                immediateEffect: AbilityHelper.immediateEffects.conditional({
                    condition: (context) => cardStates.getLastKnownProperties(context.target as IUnitCard).asUnit().asInPlay().capturedUnits.length > 0,
                    onTrue: AbilityHelper.immediateEffects.damage({ amount: 6 }),
                    onFalse: AbilityHelper.immediateEffects.damage({ amount: 3 })
                })
            }
        });
    }
}
