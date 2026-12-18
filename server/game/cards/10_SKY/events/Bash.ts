import type { IAbilityHelper } from '../../../AbilityHelper';
import { EventCard } from '../../../core/card/EventCard';
import type { IEventAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { RelativePlayer, WildcardCardType, WildcardZoneName, ZoneName } from '../../../core/Constants';

export default class Bash extends EventCard {
    protected override getImplementationId() {
        return {
            id: 'bash-id',
            internalName: 'bash',
        };
    }

    public override setupCardAbilities(registrar: IEventAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.setEventAbility({
            title: 'A friendly unit deals damage equal to its remaining HP to another unit in its arena',
            targetResolvers: {
                friendlyUnit: {
                    activePromptTitle: 'Choose a friendly unit to deal damage equal to its remaining HP',
                    zoneFilter: WildcardZoneName.AnyArena,
                    controller: RelativePlayer.Self,
                    cardTypeFilter: WildcardCardType.Unit,
                },
                damageTarget: {
                    dependsOn: 'friendlyUnit',
                    activePromptTitle: (context) => `Deal ${context.targets.friendlyUnit.remainingHp} damage to another ${context.targets.friendlyUnit.zoneName === ZoneName.GroundArena ? 'ground' : 'space'} unit`,
                    cardTypeFilter: WildcardCardType.Unit,
                    cardCondition: (card, context) =>
                        card !== context.targets.friendlyUnit &&
                        card.zoneName === context.targets.friendlyUnit.zoneName,
                    immediateEffect: AbilityHelper.immediateEffects.damage((context) => ({
                        amount: context.targets.friendlyUnit.remainingHp,
                        source: context.targets.friendlyUnit,
                    })),
                }
            }
        });
    }
}
