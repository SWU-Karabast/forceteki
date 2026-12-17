import type { IAbilityHelper } from '../../../AbilityHelper';
import type { ILeaderUnitAbilityRegistrar, ILeaderUnitLeaderSideAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { LeaderUnitCard } from '../../../core/card/LeaderUnitCard';
import { KeywordName, WildcardZoneName } from '../../../core/Constants';
import { TextHelper } from '../../../core/utils/TextHelper';
import type { ICardStateGetter } from '../../../core/lki/CardStateGetter';

export default class MoffGideonFormidableCommander extends LeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: '2503039837',
            internalName: 'moff-gideon#formidable-commander',
        };
    }

    protected override setupLeaderSideAbilities(registrar: ILeaderUnitLeaderSideAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addActionAbility({
            title: 'Attack with a unit that costs 3 or less. If it\'s attacking a unit, it gets +1/+0 for this attack',
            cost: AbilityHelper.costs.exhaustSelf(),
            targetResolver: {
                cardCondition: (card) => card.isUnit() && card.cost <= 3,
                immediateEffect: AbilityHelper.immediateEffects.attack({
                    attackerLastingEffects: {
                        condition: (attack) => cardStates.getLastKnownProperties(attack.getSingleTarget()).isUnit(),
                        effect: AbilityHelper.ongoingEffects.modifyStats({ power: 1, hp: 0 })
                    }
                })
            }
        });
    }

    protected override setupLeaderUnitSideAbilities(registrar: ILeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addConstantAbility({
            title: `Each friendly unit that costs 3 or less gets +1/+0 and gains ${TextHelper.Overwhelm} while attacking an enemy unit`,
            targetZoneFilter: WildcardZoneName.AnyArena,
            // LKI migration, temporary: `card.activeAttack?.getSingleTarget().isUnit()` stays on the live card: the rewrite cannot keep its optional chaining.
            // D-40 moves it onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
            // Final form, roughly: `cardStates.getLastKnownProperties(cardCurrent.activeAttack.getSingleTarget()).isUnit()`, after a test that `cardCurrent.activeAttack` is there.
            matchTarget: (card, context) => card.isUnit() && card.isAttacking() && card.controller === context.player && card.cost <= 3 && card.activeAttack?.getSingleTarget().isUnit(),
            ongoingEffect: [AbilityHelper.ongoingEffects.gainKeyword(KeywordName.Overwhelm), AbilityHelper.ongoingEffects.modifyStats({ power: 1, hp: 0 })],
        });
    }
}
