// A callback's untyped parameter, here the unit an ongoing effect is calculated for, gets the reference's overload of
// `getCurrentProperties`, whose view has the presence members, the zone among them. So its reads need no narrowing,
// and the parameter keeps its type, whether or not it is also used another way.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../core/card/NonLeaderUnitCard';
import { RelativePlayer, ZoneName } from '../../core/Constants';
import type { ICardStateGetter } from '../../core/lki/CardStateGetter';

export default class UntypedParameter extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return { id: 'fixture-untyped-parameter', internalName: 'fixture-untyped-parameter' };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addConstantAbility({
            title: 'Each friendly ground unit gets +1/+0',
            targetController: RelativePlayer.Self,
            ongoingEffect: AbilityHelper.ongoingEffects.modifyStats((unit: any) => ({ power: cardStates.getCurrentProperties(unit).zoneName === ZoneName.GroundArena ? 1 : 0, hp: 0 }))
        });

        registrar.addConstantAbility({
            title: 'Each other friendly space unit gets +0/+1',
            targetController: RelativePlayer.Self,
            ongoingEffect: AbilityHelper.ongoingEffects.modifyStats((unit, context) => ({ power: 0, hp: cardStates.getCurrentProperties(unit).zoneName === ZoneName.SpaceArena && unit !== context.source ? 1 : 0 }))
        });
    }
}
