// A candidate handed to a call that takes a reference (a watcher's query, `canAttach` on an untyped target) is handed
// its `ref`, and `query(card, card.inPlayId)` becomes `query(card.ref)`: both name the same copy, as
// `cardStates.getIdentity(card)` does. Handed on any other way, it is listed for a hand fix: to a helper that takes a
// card, which no longer compiles; to one that takes it untyped, which would be given the view without a compile
// error; and into a list of cards.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { AbilityContext } from '../../core/ability/AbilityContext';
import type { INonLeaderUnitAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import type { Card } from '../../core/card/Card';
import { NonLeaderUnitCard } from '../../core/card/NonLeaderUnitCard';
import { RelativePlayer, TargetMode, WildcardCardType, WildcardRelativePlayer } from '../../core/Constants';
import type { ICardReference } from '../../core/lki/CardRef';
import type { ICardStateGetter } from '../../core/lki/CardStateGetter';
import type { StateWatcherRegistrar } from '../../core/stateWatcher/StateWatcherRegistrar';
import type { AttacksThisPhaseWatcher } from '../../stateWatchers/AttacksThisPhaseWatcher';
import type { UnitsHealedThisPhaseWatcher } from '../../stateWatchers/UnitsHealedThisPhaseWatcher';

export default class SwitchHandOff extends NonLeaderUnitCard {
    private attacksThisPhaseWatcher: AttacksThisPhaseWatcher;
    private unitsHealedThisPhaseWatcher: UnitsHealedThisPhaseWatcher;

    protected override getImplementationId() {
        return { id: 'fixture-switch-hand-off', internalName: 'fixture-switch-hand-off' };
    }

    protected override setupStateWatchers(registrar: StateWatcherRegistrar, AbilityHelper: IAbilityHelper): void {
        this.attacksThisPhaseWatcher = AbilityHelper.stateWatchers.attacksThisPhase();
        this.unitsHealedThisPhaseWatcher = AbilityHelper.stateWatchers.unitsHealedThisPhase();
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addWhenPlayedAbility({
            title: 'Ready a friendly unit that attacked this phase or was healed this phase',
            targetResolver: {
                cardTypeFilter: WildcardCardType.Unit,
                controller: RelativePlayer.Self,
                cardCondition: (card) => card.isUnit() &&
                  (this.attacksThisPhaseWatcher.cardDidAttack(card) || this.unitsHealedThisPhaseWatcher.wasHealedThisPhase(card, card.inPlayId)),
                immediateEffect: AbilityHelper.immediateEffects.ready()
            }
        });

        registrar.addOnAttackAbility({
            title: 'Attach an upgrade to a unit it can be attached to',
            targetResolvers: {
                upgrade: {
                    cardTypeFilter: WildcardCardType.Upgrade,
                    controller: WildcardRelativePlayer.Any
                },
                unit: {
                    dependsOn: 'upgrade',
                    cardTypeFilter: WildcardCardType.Unit,
                    cardCondition: (card, context) => context.targets.upgrade.canAttach(card, context, context.player),
                    immediateEffect: AbilityHelper.immediateEffects.attachUpgrade((context) => ({
                        upgrade: context.targets.upgrade,
                        target: context.targets.unit
                    }))
                }
            }
        });

        registrar.addWhenDefeatedAbility({
            title: 'Give an Experience token to a unit that costs 5 or more',
            targetResolver: {
                cardTypeFilter: WildcardCardType.Unit,
                cardCondition: (card) => this.isExpensive(card),
                immediateEffect: AbilityHelper.immediateEffects.giveExperience()
            }
        });

        registrar.addActionAbility({
            title: 'Exhaust up to 3 units in one arena with combined cost 6 or less, not chosen before',
            targetResolver: {
                mode: TargetMode.UpTo,
                numCards: 3,
                cardTypeFilter: WildcardCardType.Unit,
                cardCondition: (card, context) => !this.chosenBefore(context).includes(cardStates.getIdentity(card)),
                multiSelectCardCondition: (card, selectedCards) => this.isSameZone(card, selectedCards) && this.costSum(selectedCards.concat(card), cardStates) <= 6,
                immediateEffect: AbilityHelper.immediateEffects.exhaust()
            }
        });
    }

    private isExpensive(card) {
        return card.cost >= 5;
    }

    private chosenBefore(context: AbilityContext): readonly ICardReference[] {
        return context.targets.chosenBefore ?? [];
    }

    private isSameZone(card: Card, selectedCards: Card[]): boolean {
        return selectedCards.length === 0 || card.zoneName === selectedCards[0].zoneName;
    }

    private costSum(cards: Card[], cardStates: ICardStateGetter): number {
        let costSum = 0;
        for (const card of cards) {
            const lastKnownCard = cardStates.getLastKnownProperties(card);
            costSum += lastKnownCard.hasCost() ? lastKnownCard.cost : 0;
        }
        return costSum;
    }
}
