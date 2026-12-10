// A callback's untyped parameter, here the unit an ongoing effect is calculated for, gets the reference's overload of
// `getCurrentProperties`, which has no zone. Where every use of it is a read that the codemod rewrites, it is typed
// `Card`, which gives the card's full current view; where it is also used another way, it stays untyped and its view
// is narrowed with `.asSameCopy()`.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../core/card/NonLeaderUnitCard';
import { RelativePlayer, ZoneName } from '../../core/Constants';
import type { Card } from '../../core/card/Card';
import type { ICardStateGetter } from '../../core/lki/CardStateGetter';

export default class UntypedParameter extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return { id: 'fixture-untyped-parameter', internalName: 'fixture-untyped-parameter' };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addConstantAbility({
            title: 'Each friendly ground unit gets +1/+0',
            targetController: RelativePlayer.Self,
            ongoingEffect: AbilityHelper.ongoingEffects.modifyStats((unit: Card) => ({ power: cardStates.getCurrentProperties(unit).zoneName === ZoneName.GroundArena ? 1 : 0, hp: 0 }))
        });

        registrar.addConstantAbility({
            title: 'Each other friendly space unit gets +0/+1',
            targetController: RelativePlayer.Self,
            ongoingEffect: AbilityHelper.ongoingEffects.modifyStats((unit, context) => ({ power: 0, hp: cardStates.getCurrentProperties(unit).asSameCopy().zoneName === ZoneName.SpaceArena && unit !== context.source ? 1 : 0 }))
        });
    }
}
