import type { IUpgradeAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { UpgradeCard } from '../../../core/card/UpgradeCard';
import { DamageModificationType, Trait } from '../../../core/Constants';
import type { IAbilityHelper } from '../../../AbilityHelper';
import type { ICardStateGetter } from '../../../core/lki/CardStateGetter';

export default class BobaFettsArmor extends UpgradeCard {
    protected override getImplementationId() {
        return {
            id: '5738033724',
            internalName: 'boba-fetts-armor'
        };
    }

    public override setupCardAbilities(registrar: IUpgradeAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.setAttachCondition((context) => !cardStates.getLastKnownProperties(context.attachTarget).hasSomeTrait(Trait.Vehicle));

        registrar.addDamageModificationAbility({
            title: 'If attached unit is Boba Fett and damage would be dealt to him, prevent 2 of that damage',
            modificationType: DamageModificationType.Reduce,
            amount: 2,
            // LKI migration, temporary: `context.source.isUpgrade()` stays on the live card to narrow it for `context.source.parentCard`.
            // Phase 4 moves it onto the view (long-term-project-docs/lki-migration-guide.md, "Checks kept on the live card").
            shouldCardHaveDamageModification: (card, context) => context.source.isUpgrade() && card === context.source.parentCard && cardStates.getLastKnownProperties(context.source.parentCard).title === 'Boba Fett'
        });
    }
}