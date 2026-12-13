import type { ICardDataJson } from '../../../../utils/cardData/CardDataInterfaces';
import type { IAbilityHelper } from '../../../AbilityHelper';
import type { IUpgradeAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { TokenUpgradeCard } from '../../../core/card/TokenCards';
import { DamageModificationType, TokenUpgradeName } from '../../../core/Constants';
import type { Player } from '../../../core/Player';
import type { ICardStateGetter } from '../../../core/lki/CardStateGetter';

export default class Shield extends TokenUpgradeCard {
    /** Indicates that the shield be prioritized for removal if multiple shields are present (currently only for Jetpack) */
    public readonly highPriorityRemoval: boolean;

    protected override getImplementationId() {
        return {
            id: '8752877738',
            internalName: 'shield',
        };
    }

    public constructor(
        owner: Player,
        cardData: ICardDataJson,
        additionalProperties?: any
    ) {
        super(owner, cardData);

        this.highPriorityRemoval = !!additionalProperties?.highPriorityRemoval;
    }

    public override isShield(): this is Shield {
        return true;
    }

    public override get tokenName(): TokenUpgradeName {
        return TokenUpgradeName.Shield;
    }

    public override setupCardAbilities(registrar: IUpgradeAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addDamageModificationAbility({
            title: 'Defeat Shield to prevent attached unit from taking damage',
            contextTitle: (context) => {
                const sourceCardLki = cardStates.getLastKnownProperties(context.source);
                return `Defeat ${sourceCardLki.title} to prevent ${sourceCardLki.wasInPlay() ? cardStates.getLastKnownProperties(sourceCardLki.asUpgrade().asInPlay().parentCard).title : 'attached unit'} from taking damage`;
            },
            modificationType: DamageModificationType.Replace,
            // LKI migration, temporary: `context.source.isUpgrade()` stays on the live card to narrow it for `context.source.parentCard`.
            // D-40 moves it onto the view with the use it narrows for (long-term-project-docs/lki-migration-guide.md, "Checks kept on the live card").
            // Final form, roughly: `cardStates.getLastKnownProperties(context.source).isUpgrade()`.
            // LKI migration, temporary: `context.source.parentCard` stays on the live card: it is compared with cards, which a reference never equals.
            // D-40's flip compares references instead (long-term-project-docs/lki-migration-guide.md, "Card-valued members used as cards").
            // Final form, roughly: `cardStates.getLastKnownProperties(context.source).asUpgrade().asInPlay().parentCard`.
            shouldCardHaveDamageModification: (card, context) =>
                context.source.isUpgrade() &&
                card === context.source.parentCard,
            replaceWithEffect: AbilityHelper.immediateEffects.defeat(),
        });
    }
}
