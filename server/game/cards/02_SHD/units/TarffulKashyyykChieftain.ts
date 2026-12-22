import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import { DamageType, RelativePlayer, Trait, WildcardCardType, ZoneName } from '../../../core/Constants';
import type { ICardStateGetter } from '../../../core/lki/CardStateGetter';

export default class TarffulKashyyykChieftain extends NonLeaderUnitCard {
    protected override getImplementationId () {
        return {
            id: '7022736145',
            internalName: 'tarfful#kashyyyk-chieftain'
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addTriggeredAbility({
            title: 'That unit deals that much damage to an enemy ground unit',
            when: {
                onDamageDealt: (event, context) => {
                    if (event.type !== DamageType.Combat || event.willDefeat) {
                        return false;
                    }
                    const cardLki = cardStates.getLastKnownProperties(event.card);
                    return cardLki.hasSomeTrait(Trait.Wookiee) && cardLki.controller === context.player;
                }
            },
            targetResolver: {
                controller: RelativePlayer.Opponent,
                cardTypeFilter: WildcardCardType.Unit,
                zoneFilter: ZoneName.GroundArena,
                immediateEffect: AbilityHelper.immediateEffects.damage((context) => ({
                    amount: context.event.amount,
                    source: context.event.card
                }))
            }
        });
    }
}
