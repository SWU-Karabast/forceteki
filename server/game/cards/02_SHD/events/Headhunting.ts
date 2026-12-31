import type { IAbilityHelper } from '../../../AbilityHelper';
import type { Attack } from '../../../core/attack/Attack';
import { EventCard } from '../../../core/card/EventCard';
import type { IEventAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { Trait } from '../../../core/Constants';
import type { ICardStateGetter } from '../../../core/lki/CardStateGetter';

export default class Headhunting extends EventCard {
    protected override getImplementationId() {
        return {
            id: '5896817672',
            internalName: 'headhunting',
        };
    }

    public override setupCardAbilities(registrar: IEventAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.setEventAbility({
            title: 'Attack with up to 3 units',
            immediateEffect: AbilityHelper.immediateEffects.sequential([
                this.buildBountyHunterAttackEffect(AbilityHelper, cardStates),
                this.buildBountyHunterAttackEffect(AbilityHelper, cardStates),
                this.buildBountyHunterAttackEffect(AbilityHelper, cardStates)
            ])
        });
    }

    private buildBountyHunterAttackEffect(AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        return AbilityHelper.immediateEffects.selectCard({
            immediateEffect: AbilityHelper.immediateEffects.attack({
                targetCondition: (card) => !card.isBase(),
                attackerLastingEffects: {
                    effect: AbilityHelper.ongoingEffects.modifyStats({ power: 2, hp: 0 }),
                    condition: (attack: Attack) => cardStates.getLastKnownProperties(attack.attacker).hasSomeTrait(Trait.BountyHunter)
                },
                optional: true
            })
        });
    }
}
