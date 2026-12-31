import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import { KeywordName, WildcardCardType, ZoneName } from '../../../core/Constants';
import { TextHelper } from '../../../core/utils/TextHelper';

export default class FifthBrotherFearHunter extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: '8395007579',
            internalName: 'fifth-brother#fear-hunter',
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addOnAttackAbility({
            title: 'Deal 1 damage to this unit and 1 damage to another ground unit',
            optional: true,
            immediateEffect: AbilityHelper.immediateEffects.simultaneous([
                AbilityHelper.immediateEffects.damage((context) => ({
                    target: context.source,
                    amount: 1
                })),
                AbilityHelper.immediateEffects.selectCard({
                    cardTypeFilter: WildcardCardType.Unit,
                    zoneFilter: ZoneName.GroundArena,
                    excludeSelf: true,
                    immediateEffect: AbilityHelper.immediateEffects.damage({ amount: 1 }),
                })
            ])
        });

        registrar.addConstantAbility({
            title: `This unit gains ${TextHelper.Raid(1)} for each damage on him`,
            // LKI migration, temporary: `target.damage` stays on the live card: the codemod cannot tell that `target` is a card.
            // D-40 moves it onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
            // Final form, roughly: `targetCurrent.asDamageable().damage`.
            ongoingEffect: AbilityHelper.ongoingEffects.gainKeyword(
                (target) => ({ keyword: KeywordName.Raid, amount: target.damage })
            )
        });
    }
}
