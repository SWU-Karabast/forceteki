import { EventName, MetaEventName } from '../Constants';
import { Contract } from '../utils/Contract';
import { EnumHelpers } from '../utils/EnumHelpers';
import type { EventWindow } from './EventWindow';
import type { AbilityContext } from '../ability/AbilityContext';
import type { CardRef, ICardReference } from '../lki/CardRef';
import type { ILastKnownInformation } from './LastKnownInformation';

export enum EventResolutionStatus {
    CREATED = 'created',
    CANCELLED = 'cancelled',
    REPLACED = 'replaced',
    RESOLVING = 'resolving',
    RESOLVED = 'resolved'
}

export class GameEvent {
    public readonly isMetaEvent: boolean;
    public condition = (event) => true;
    public order = 0;
    public isContingent = false;
    public readonly name: string;

    /**
     * Reference to the card this event is about, bound while the event resolves so later reads name
     * the identity the event fired on rather than whatever occupies that card now.
     *
     * Set only via {@link setLastKnownInformation}, so it is present on exactly the events that
     * carry last known information.
     *
     * LKI migration, temporary: a second field beside `card`, which holds the live Card: events carry cards
     * until D-40's flip.
     * The flip makes `card` this reference, and the cleanup after it removes `cardRef` (long-term-project-docs/lki-migration-guide.md, "Coming next").
     * Final form: deleted at C9; `event.card`, a reference from C8, takes its place, as in `cardStates.getLastKnownProperties(event.card)`.
     */
    public get cardRef(): ICardReference | undefined {
        return this._cardRef;
    }

    /**
     * Characteristics of {@link cardRef}'s card as of the moment this event was about to resolve.
     *
     * @deprecated Reach for `cardStates.getLastKnownProperties(event.cardRef)` instead. This struct
     * is removed in phase 4 of the LKI migration.
     */
    public get lastKnownInformation(): ILastKnownInformation | undefined {
        return this._lastKnownInformation;
    }

    /**
     * Records last known information for this event.
     *
     * The struct and the reference are deliberately **inseparable**: an event carrying one without
     * the other is the bug this method exists to prevent. Events reach this from two directions —
     * the pre-resolution hook for events that resolve in a window, and a synchronous call for
     * synthetic events that never enter one (`UseWhenDefeatedSystem`). Both must produce both, and
     * a future third path cannot silently produce only the struct.
     */
    public setLastKnownInformation(info: ILastKnownInformation, cardRef: CardRef): void {
        Contract.assertNotNullLike(
            cardRef,
            `Attempting to set last known information on event ${this.name} without a card reference. ` +
            'Every path that captures last known information must also bind the reference it describes.'
        );

        this._lastKnownInformation = info;
        this._cardRef = cardRef;
    }

    public get eventId() {
        return this._eventId;
    }

    private _cardRef?: CardRef;
    private _lastKnownInformation?: ILastKnownInformation;
    private cleanupHandlers: (() => void)[] = [];
    private _context = null;
    private contingentEventsGenerator?: () => any[] = null;
    private handler?: (event: GameEvent) => void;
    private replacementEventsGenerator?: () => any[] = null;
    private _preResolutionEffect = null;
    private replacementEvents: any[] = [];
    private resolutionStatus: EventResolutionStatus = EventResolutionStatus.CREATED;
    private _window: EventWindow = null;
    private _replacesEvent?: GameEvent;

    /** The event whose contingent events generator created this one, if any. See {@link generateContingentEvents}. */
    private _contingentSourceEvent?: GameEvent;

    /** A unique ID which can be captured in state if necessary. */
    private readonly _eventId: number;

    public get context(): AbilityContext | null {
        return this._context;
    }

    public get canResolve(): boolean {
        return this.resolutionStatus === EventResolutionStatus.CREATED;
    }

    public get isCancelled() {
        return this.resolutionStatus === EventResolutionStatus.CANCELLED;
    }

    public get isCancelledOrReplaced() {
        return [EventResolutionStatus.CANCELLED, EventResolutionStatus.REPLACED].includes(this.resolutionStatus);
    }

    public get isReplaced() {
        return this.resolutionStatus === EventResolutionStatus.REPLACED;
    }

    public get isReplacementEvent() {
        return this._replacesEvent != null;
    }

    public get isResolved() {
        return this.resolutionStatus === EventResolutionStatus.RESOLVED;
    }

    public get isResolvedOrReplacementResolved() {
        if (this.resolutionStatus === EventResolutionStatus.RESOLVED) {
            return true;
        }

        if (this.resolutionStatus !== EventResolutionStatus.REPLACED) {
            return false;
        }

        // an event replaced with no replacement events (see replaceWithNoEffect) counts as resolved
        if (this.replacementEvents.length === 0) {
            return true;
        }

        return this.replacementEvents.every((event) => event.isResolvedOrReplacementResolved);
    }

    public get replacesEvent(): GameEvent | undefined {
        return this._replacesEvent;
    }

    public get window(): EventWindow | null {
        return this._window;
    }

    public constructor(
        name: string,
        context: AbilityContext,
        params: any,
        handler?: (event: GameEvent) => void
    ) {
        if (EnumHelpers.isEnumValue(name, EventName)) {
            this.isMetaEvent = false;
        } else if (EnumHelpers.isEnumValue(name, MetaEventName)) {
            this.isMetaEvent = true;
        } else {
            Contract.fail(`Unknown event name: ${name}`);
        }

        this.name = name;
        this.handler = handler;
        this._context = context;
        this._eventId = context.game.getNextGameEventId();

        Contract.assertTrue(params == null || !('context' in params), `Attempting set 'context' property for ${this} via params. Context must be set via constructor parameter`);

        // LKI migration, temporary: card fields copied from the params (card, parentCard, attacker, …), and those systems
        // assign later, hold live Cards: events carry cards until D-40's flip.
        // D-40's C4 (phase 2, widened) makes each card field an accessor writing through exposeCard, which returns references from the flip (long-term-project-docs/lki-migration-guide.md, "Coming next").
        // Final form, roughly: `public set card(card) { this._card = exposeCard(card); }` and the like for every card field, so this loop assigns through them unchanged.
        for (const key in params) {
            if (key in params) {
                this[key] = params[key];
            }
        }
    }

    public executeHandler() {
        Contract.assertTrue(this.canResolve, `Attempting to execute handler for ${this.name} but it is not in a resolvable state: ${this.resolutionStatus}`);

        this.resolutionStatus = EventResolutionStatus.RESOLVING;
        if (this.handler) {
            this.handler(this);
        }
        this.resolutionStatus = EventResolutionStatus.RESOLVED;
    }

    public setHandler(newHandler) {
        Contract.assertNotNullLike(newHandler, `Attempting to set null handler for ${this.name}`);
        Contract.assertIsNullLike(this.handler, `Attempting to set handler for ${this.name} but it already has a value`);

        this.handler = newHandler;
    }

    public cancel() {
        this.removeFromWindowWithStatus(EventResolutionStatus.CANCELLED);
    }

    /**
     * Marks this event as fully replaced by an effect with no replacement event (e.g. "prevent that damage").
     * It will not resolve or trigger abilities, but counts as resolved for "if you do" (CR 8.9).
     */
    public replaceWithNoEffect() {
        this.removeFromWindowWithStatus(EventResolutionStatus.REPLACED);
    }

    private removeFromWindowWithStatus(status: EventResolutionStatus) {
        this.resolutionStatus = status;
        if (this._window) {
            this._window.removeEvent(this);
        }
    }

    public setWindow(window: EventWindow) {
        Contract.assertNotNullLike(window, `Attempting to set null window for ${this.name}`);
        Contract.assertIsNullLike(this._window, `Attempting to set window ${window} for ${this.name} but it already has a value: ${this._window}`);

        this._window = window;
    }

    public checkCondition() {
        if (!this.canResolve) {
            return;
        }
        if (this.contingentSourceWasCancelledOrReplaced() || !this.condition(this)) {
            this.cancel();
        }
    }

    /**
     * A contingent event only happens as part of the event it was generated from, so it must not resolve if that
     * event (or any event further up the chain) was cancelled or replaced. For example, if a pilot upgrade's defeat
     * is replaced (Luke Skywalker, You Still With Me?), the pilot must not also leave play or be unattached.
     *
     * This matters for contingent events nested more than one level deep: those are generated together with their
     * source event, before any replacement effect has had a chance to replace it.
     */
    private contingentSourceWasCancelledOrReplaced(): boolean {
        for (let source = this._contingentSourceEvent; source != null; source = source._contingentSourceEvent) {
            if (source.isCancelledOrReplaced) {
                return true;
            }
        }

        return false;
    }

    // TODO: refactor this to allow for "partial" replacement effects like Boba Fett's Armor
    public setReplacementEvent(replacementEvent: any) {
        Contract.assertNotNullLike(replacementEvent, `Attempting to set null replacementEvent for ${this.name}`);
        Contract.assertNotNullLike(this.replacementEvents, 'GameEvent.replacementEvents can not be null');

        this.replacementEvents.push(replacementEvent);
        replacementEvent.setReplacesEvent(this);
        this.resolutionStatus = EventResolutionStatus.REPLACED;
    }

    /**
     * Sets the replacement events generator function for this event. When the event is resolved,
     * the generator function will be called to generate any potential replacement events.
     *
     * This is generally used by game systems to set replacement events to handle specific game rules.
     * For example, the `TakeControlOfUnitSystem` uses this to ensure that a leader unit never changes control,
     * but is defeated instead.
     *
     * To create a replacement effect for a card ability (like the Shield token), use the `addReplacementEffectAbility`
     * method on the card instead.
     */
    public setReplacementEventsGenerator(generator: (event) => any[]) {
        Contract.assertIsNullLike(this.replacementEventsGenerator, 'Attempting to set replacementEventGenerator but it already has a value');

        this.replacementEventsGenerator = () => generator(this);
    }

    public generateReplacementEvents(): any[] {
        const replacementEvents = this.replacementEventsGenerator ? this.replacementEventsGenerator() : [];

        for (const event of replacementEvents) {
            event.setReplacesEvent(this);
        }

        return replacementEvents;
    }

    public setContingentEventsGenerator(generator: (event) => any[]) {
        Contract.assertIsNullLike(this.contingentEventsGenerator, 'Attempting to set contingentEventsGenerator but it already has a value');

        this.contingentEventsGenerator = () => generator(this);
    }

    /** If this event is a replacement event, sets the original event that it replaces */
    public setReplacesEvent(replacesEvent: GameEvent) {
        Contract.assertIsNullLike(this._replacesEvent, () => `Attempting to set replacesEvent but it already has a value: ${this._replacesEvent.name}`);

        this._replacesEvent = replacesEvent;
    }

    public generateContingentEvents(): any[] {
        const contingentEvents = this.contingentEventsGenerator ? this.contingentEventsGenerator() : [];
        for (const contingentEvent of contingentEvents) {
            contingentEvent._contingentSourceEvent = this;
        }

        // recursively generate contingent events in case the new contingent events also have contingent events
        let i = 0;
        while (i < contingentEvents.length) {
            if (i > 1000) {
                throw new Error(`Infinite loop detected in contingent event generation in event ${this.name}. Last event in list: ${contingentEvents[i].name}`);
            }

            const newContingentEvents = contingentEvents[i].generateContingentEvents();
            contingentEvents.push(...newContingentEvents);

            i++;
        }

        return contingentEvents;
    }

    public setPreResolutionEffect(preResolutionEffect: (event) => void) {
        Contract.assertIsNullLike(this._preResolutionEffect, 'Attempting to set preResolutionEffect but it already has a value');

        this._preResolutionEffect = preResolutionEffect;
    }

    public preResolutionEffect() {
        if (this._preResolutionEffect) {
            this._preResolutionEffect(this);
        }
    }

    public addCleanupHandler(handler) {
        this.cleanupHandlers.push(handler);
    }

    public cleanup() {
        for (const handler of this.cleanupHandlers) {
            handler();
        }
    }

    public findEventInReplacements(): GameEvent | undefined {
        if (this._context?.event?.isReplaced && this._context.event?.replacementEvents) {
            return this._context.event.replacementEvents.find((e: any) => e === this);
        }
        return undefined;
    }

    /**
     * Returns the event or its replacement effect events that are resolved.
     *
     * If the event is not resolved, it returns an empty array.
     * If the event is resolved, it returns only itself.
     * If the event has been replaced, it returns all replacement effect events that are resolved.
     *
     * @returns {GameEvent[]} An array of resolved events.
     */
    public get resolvedEvents(): GameEvent[] {
        if (!this.isResolvedOrReplacementResolved) {
            return [];
        }

        if (this.isResolved) {
            return [this];
        }

        return this.replacementEvents.flatMap((event) => event.resolvedEvents);
    }
}
