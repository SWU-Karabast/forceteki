import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import { KeywordName, Trait, ZoneName } from '../../../core/Constants';
import { TextHelper } from '../../../core/utils/TextHelper';

export default class GeneralHuxMaliciousCompliance extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: 'general-hux#malicious-compliance-id',
            internalName: 'general-hux#malicious-compliance',
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, abilityHelper: IAbilityHelper) {
        registrar.addConstantAbility({
            title: `While you control a ${TextHelper.Trait.FirstOrder} leader, this unit gets +0/+2 and gains ${TextHelper.Overwhelm}`,
            condition: (context) => context.player.hasSomeLeaderCard({ trait: Trait.FirstOrder }),
            ongoingEffect: [
                abilityHelper.ongoingEffects.modifyStats({ power: 0, hp: 2 }),
                abilityHelper.ongoingEffects.gainKeyword(KeywordName.Overwhelm)
            ]
        });

        registrar.addConstantAbility({
            title: 'While an opponent controls a ground unit, this unit can\'t attack bases',
            condition: (context) => context.player.opponent.hasSomeArenaUnit({ arena: ZoneName.GroundArena }),
            ongoingEffect: abilityHelper.ongoingEffects.cannotAttackBase()
        });
    }
}
