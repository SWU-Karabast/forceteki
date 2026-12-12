// The card an upgrade's attach condition is asked about, `context.attachTarget`, is a candidate (D-38), as an
// `attachTargetCondition`'s parameter is: read directly, so the codemod leaves it as it is. The upgrade's own card is
// not one.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { IUpgradeAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import { UpgradeCard } from '../../core/card/UpgradeCard';
import { Trait } from '../../core/Constants';
import type { ICardStateGetter } from '../../core/lki/CardStateGetter';

export default class AttachCondition extends UpgradeCard {
    protected override getImplementationId() {
        return { id: 'fixture-attach-condition', internalName: 'fixture-attach-condition' };
    }

    public override setupCardAbilities(registrar: IUpgradeAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.setAttachCondition((context) =>
            !context.attachTarget.hasSomeTrait(Trait.Vehicle) &&
            context.attachTarget.controller === context.controllingPlayer &&
            context.attachTarget.title !== cardStates.getLastKnownProperties(context.source).title
        );

        registrar.addGainOnAttackAbilityTargetingAttached({
            title: 'Draw a card',
            immediateEffect: AbilityHelper.immediateEffects.draw()
        });
    }
}
