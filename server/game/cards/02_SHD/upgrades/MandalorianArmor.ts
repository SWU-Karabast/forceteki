import type { IAbilityHelper } from '../../../AbilityHelper';
import type { IUpgradeAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { UpgradeCard } from '../../../core/card/UpgradeCard';
import { Trait } from '../../../core/Constants';

export default class MandalorianArmor extends UpgradeCard {
    protected override getImplementationId() {
        return {
            id: '3514010297',
            internalName: 'mandalorian-armor'
        };
    }

    public override setupCardAbilities(registrar: IUpgradeAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.setAttachCondition((context) => !context.attachTarget.hasSomeTrait(Trait.Vehicle));

        registrar.addWhenPlayedAbility({
            title: 'Give a Shield token to attached unit.',
            immediateEffect: AbilityHelper.immediateEffects.conditional((context) => ({
                // LKI migration, temporary: `context.source.parentCard?.hasSomeTrait()` stays on the live card: the rewrite cannot keep its optional chaining.
                // Phase 4 moves it onto the view by hand (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
                condition: context.source.parentCard?.hasSomeTrait(Trait.Mandalorian),
                // LKI migration, temporary: `context.source.parentCard` stays on the live card: it is handed to a system, which takes a card.
                // Phase 2 lets systems take a reference (long-term-project-docs/lki-migration-guide.md, "Card-valued members used as cards").
                onTrue: AbilityHelper.immediateEffects.giveShield({ target: context.source.parentCard }),
            }))
        });
    }
}
