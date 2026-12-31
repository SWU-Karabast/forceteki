import { StateWatcher } from '../core/stateWatcher/StateWatcher';
import { StateWatcherName } from '../core/Constants';
import type { StateWatcherRegistrar } from '../core/stateWatcher/StateWatcherRegistrar';
import type { Player } from '../core/Player';
import type { IUnitCard } from '../core/card/propertyMixins/UnitProperties';
import type { Game } from '../core/Game';
import type { UnwrapRefObject } from '../core/GameObjectBase';
import type { ICardReference } from '../core/lki/CardRef';
import { currentCardOf } from '../core/lki/CardStateGetter';

import { registerState, type GameObjectId } from '../core/GameObjectUtils';

export interface HealedUnitEntry {
    unit: GameObjectId<IUnitCard>;
    inPlayId: number;
    controlledBy: GameObjectId<Player>;
}

export type IUnitsHealedThisPhase = HealedUnitEntry[];

@registerState()
export class UnitsHealedThisPhaseWatcher extends StateWatcher<HealedUnitEntry> {
    public constructor(
        game: Game,
        registrar: StateWatcherRegistrar) {
        super(game, StateWatcherName.UnitsHealedThisPhase, registrar);
    }

    /**
     * Returns an array of {@link HealedUnitEntry} objects representing every unit defeated
     * this phase so far, as well as the controlling and defeating player.
     */
    public override getCurrentValue() {
        return super.getCurrentValue();
    }

    protected override mapCurrentValue(stateValue: HealedUnitEntry[]): UnwrapRefObject<HealedUnitEntry>[] {
        return stateValue.map((x) => ({ inPlayId: x.inPlayId, unit: this.game.getFromId(x.unit), controlledBy: this.game.getFromId(x.controlledBy) }));
    }

    /**
     * Check if a specific copy of a unit was healed this phase: the card's copy in play now, or its most
     * recent one in play if it is not in play, unless `inPlayId` names another. A reference must name the
     * card's current copy (see `currentCardOf`), and is answered about the same copy in play as the card.
     */
    public wasHealedThisPhase(ref: ICardReference): boolean;
    public wasHealedThisPhase(card: IUnitCard, inPlayId?: number): boolean;
    public wasHealedThisPhase(cardOrRef: IUnitCard | ICardReference, inPlayId?: number): boolean {
        const card = currentCardOf(cardOrRef);
        const inPlayIdToCheck = inPlayId ?? (card.isInPlay() ? card.inPlayId : card.mostRecentInPlayId);

        return this.getCurrentValue().some(
            (entry) => entry.unit === card && entry.inPlayId === inPlayIdToCheck
        );
    }

    protected override setupWatcher() {
        // on damage healed, add the card to the player's list of cards healed this phase
        this.addUpdater({
            when: {
                onDamageHealed: (context) => context.card.isUnit(),
            },
            update: (currentState: IUnitsHealedThisPhase, event: any) =>
                currentState.concat({ unit: event.card.getObjectId(), inPlayId: event.card.inPlayId, controlledBy: event.card.controller.getObjectId() })
        });
    }

    protected override getResetValue(): IUnitsHealedThisPhase {
        return [];
    }
}
