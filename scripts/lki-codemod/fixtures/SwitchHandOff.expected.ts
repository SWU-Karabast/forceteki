// hand fix, input line 66: hands the candidate to `isExpensive()`, which takes it untyped, so it would be given the view without a compile error: switch it by hand
// hand fix, input line 78: hands the candidate to `isSameZone()`, which takes a card and no reference: switch it by hand
// hand fix, input line 78: hands the candidate to `concat()`, which takes a card and no reference: switch it by hand
// against views, line 83: Argument of type 'ICurrentUnitInPlayProperties' is not assignable to parameter of type 'Card'.
// against views, line 83: No overload matches this call.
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
                cardCondition: (currentCard) => currentCard.isUnit() &&
                  (this.attacksThisPhaseWatcher.cardDidAttack(currentCard.ref) || this.unitsHealedThisPhaseWatcher.wasHealedThisPhase(currentCard.ref)),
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
                    cardCondition: (currentCard, context) => context.targets.upgrade.canAttach(currentCard.ref, context, context.player),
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
                cardCondition: (currentCard) => this.isExpensive(currentCard),
                immediateEffect: AbilityHelper.immediateEffects.giveExperience()
            }
        });

        registrar.addActionAbility({
            title: 'Exhaust up to 3 units in one arena with combined cost 6 or less, not chosen before',
            targetResolver: {
                mode: TargetMode.UpTo,
                numCards: 3,
                cardTypeFilter: WildcardCardType.Unit,
                cardCondition: (currentCard, context) => !this.chosenBefore(context).includes(currentCard.ref),
                multiSelectCardCondition: (currentCard, selectedCards) => this.isSameZone(currentCard, selectedCards) && this.costSum(selectedCards.concat(currentCard), cardStates) <= 6,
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
