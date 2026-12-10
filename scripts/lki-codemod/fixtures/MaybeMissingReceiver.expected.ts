// A receiver that may be missing (`event.card`, `context.target`) gets a local at the top of the function only where
// the function dereferences it every time it runs, so the getter there fails only where today's code fails. Where it
// reads the card only after a condition, its reads are written inline, where they are.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../core/card/NonLeaderUnitCard';
import { DamageType, Trait } from '../../core/Constants';
import type { ICardStateGetter } from '../../core/lki/CardStateGetter';

export default class MaybeMissingReceiver extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return { id: 'fixture-maybe-missing-receiver', internalName: 'fixture-maybe-missing-receiver' };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addTriggeredAbility({
            title: 'When a friendly Wookiee unit takes combat damage, ready this unit',
            when: {
                onDamageDealt: (event, context) =>
                    event.type === DamageType.Combat &&
                    cardStates.getLastKnownProperties(event.card).hasSomeTrait(Trait.Wookiee) &&
                    cardStates.getLastKnownProperties(event.card).controller === context.player
            },
            immediateEffect: AbilityHelper.immediateEffects.ready()
        });

        registrar.addTriggeredAbility({
            title: 'When an enemy base takes damage, draw a card',
            when: {
                onDamageDealt: (event, context) => {
                    const lastKnownEventCard = cardStates.getLastKnownProperties(event.card);
                    return lastKnownEventCard.isBase() && lastKnownEventCard.controller !== context.player;
                }
            },
            immediateEffect: AbilityHelper.immediateEffects.draw()
        });
    }
}
