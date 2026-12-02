import type { AbilityContext } from '../ability/AbilityContext';
import type { Card } from '../card/Card';
import type { ZoneName } from '../Constants';
import type { GameEvent } from '../event/GameEvent';
import type { Player } from '../Player';

/** What a player chose, for a choice that no card or player target records (the `choice` and `name` blocks). */
export enum SwuPgnChoice {

    /** A mode of a modal effect; the value is its label, which the game announces. */
    Mode = 'mode',

    /** A number; the value is the number, which the game announces. */
    Number = 'number',

    /** A card name; the value is the name, which the game announces. */
    Name = 'name',

    /** One of the options a card's ability offers in a menu; the value is its label, the card's own words for it. */
    Select = 'select',

    /** A pick the game hides from the other seat (`logSelection: false`); the value is not written. */
    Option = 'option',

    /** "No" to something optional, or a requirement that could not be met where the game hides which it was. */
    Decline = 'decline',
}

/** What the engine tells the SWU-PGN writer directly, outside the event stream. The writer implements it. */
export interface ISwuPgnWriterHooks {

    /** A card was put into a deck: it becomes a new entity if it comes back (W-22). */
    onCardEnteredDeck(card: Card): void;

    /** A card finished a move into `zoneName` (every `Card.moveTo` and capture goes through `Card.postMoveSteps`). */
    onCardEnteredZone(card: Card, zoneName: ZoneName): void;

    /**
     * An ability limit of `card` was used or reset. The AbilityResolver can increment a limit after a decision point
     * (a late target prompt, or a cancel after costs) with no later event naming the card, so the limit reports it.
     */
    onAbilityLimitChanged(card: Card): void;

    /**
     * The card was exhausted or readied (`PlayableOrDeployableCard`), whatever did it: a cost paid with resources, or the
     * resource row moving a ready state between its cards, names no card in its event.
     */
    onCardExhaustedChanged(card: Card): void;

    /**
     * An event's handler has just run (`EventWindow.resolveEvents`), before the event's own emit: the one point every
     * resolved event passes, so the writer marks the cards it names without a listener per event name.
     */
    onEventResolved(event: GameEvent): void;

    /**
     * Every event of an event window has resolved (`EventWindow.resolveEvents`, after the last handler): the events
     * that happened together, for a writer that writes blocks.
     */
    onEventWindowResolved(events: readonly GameEvent[]): void;

    /** An event window has resolved the game state after its events (`EventWindow.postResolutionTriggers`). */
    onEventWindowSettled(): void;

    /** The engine is about to take the snapshot of a timepoint (`SnapshotManager.moveToNextTimepoint`). */
    onTimepoint(): void;

    /** A player passed in the action phase (`ActionWindow.pass`), other than by claiming a counter. */
    onPassed(player: Player): void;

    /** A player's mulligan decision is carried out (`MulliganPrompt.complete`), before the hand is put back. */
    onMulliganDecided(player: Player, mulligan: boolean): void;

    /** `player` made a choice while `context`'s ability resolved; none of these raises an event. */
    onChoice(context: AbilityContext, player: Player, choice: SwuPgnChoice, value: string): void;

    /** A delayed effect is about to do what it says (`OngoingEffectEngine.checkDelayedEffects`); `context` is the one its events carry. */
    onDelayedEffect(context: AbilityContext): void;

    /**
     * What `DiscardCardsFromHandSystem` does that no event says: `player` was told to discard and had no card to
     * (`cards` is empty), or the cards were picked at random.
     */
    onHandDiscard(context: AbilityContext, player: Player, cards: readonly Card[]): void;

    /**
     * `player` chose a player or a card from a menu the game itself shows, outside any ability: who starts with the
     * initiative, whose triggered abilities resolve first, which unit deals its combat damage first.
     */
    onChosen(player: Player, chosen: Card | Player, options?: readonly Card[]): void;

    /**
     * A triggered ability was picked to resolve from `window` (`TriggeredAbilityWindow.resolveAbility`), where
     * `waiting` abilities of its seat were waiting together, itself included.
     */
    onTriggerPicked(window: object, context: AbilityContext, waiting: number): void;
}
