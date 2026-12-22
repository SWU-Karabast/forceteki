// An upgrade's attach condition is asked about a card too, `context.attachTarget` (D-38), and the switch treats it as a
// selector callback's candidate, but for its name, since it is the context's property: `!==` becomes `is()`, the
// renamed accessors become the view's members, and casts go. A unit's member after `isUnit()` compiles on the view,
// which is a unit in play or a base.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { IUpgradeAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import type { Card } from '../../core/card/Card';
import { UpgradeCard } from '../../core/card/UpgradeCard';
import { Trait } from '../../core/Constants';

export default class SwitchAttachCondition extends UpgradeCard {
    protected override getImplementationId() {
        return { id: 'fixture-switch-attach-condition', internalName: 'fixture-switch-attach-condition' };
    }

    public override setupCardAbilities(registrar: IUpgradeAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.setAttachCondition((context) =>
            context.attachTarget !== context.source &&
            !(context.attachTarget as Card).hasSomeTrait(Trait.Vehicle) &&
            context.attachTarget.isUnit() && context.attachTarget.getPower() >= 3
        );

        registrar.addGainOnAttackAbilityTargetingAttached({
            title: 'Draw a card',
            immediateEffect: AbilityHelper.immediateEffects.draw()
        });
    }
}
