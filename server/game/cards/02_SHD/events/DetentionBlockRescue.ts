import type { IAbilityHelper } from '../../../AbilityHelper';
import { EventCard } from '../../../core/card/EventCard';
import type { IEventAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import type { IUnitCard } from '../../../core/card/propertyMixins/UnitProperties';
import { WildcardCardType } from '../../../core/Constants';
import type { ICardStateGetter } from '../../../core/lki/CardStateGetter';

export default class DetentionBlockRescue extends EventCard {
    protected override getImplementationId() {
        return {
            id: '8576088385',
            internalName: 'detention-block-rescue',
        };
    }

    public override setupCardAbilities(registrar: IEventAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.setEventAbility({
            title: 'Deal 3 damage to a unit. If that unit is guarding any captured cards, deal 6 damage instead.',
            targetResolver: {
                cardTypeFilter: WildcardCardType.Unit,
                immediateEffect: AbilityHelper.immediateEffects.conditional({
                    // LKI migration, temporary: `context.target as IUnitCard` keeps card code's cast, which picks the getter's overload for a card.
                    // D-40 drops it at its gate, C11, where card files stop importing card types (long-term-project-docs/lki-migration-guide.md, "Coming next").
                    // Final form, roughly: `cardStates.getLastKnownProperties(context.target).asUnit().asInPlay().capturedUnits.length > 0`.
                    condition: (context) => cardStates.getLastKnownProperties(context.target as IUnitCard).asUnit().asInPlay().capturedUnits.length > 0,
                    onTrue: AbilityHelper.immediateEffects.damage({ amount: 6 }),
                    onFalse: AbilityHelper.immediateEffects.damage({ amount: 3 })
                })
            }
        });
    }
}
