import type { Seat } from '@swupgn/format';
import { BLOCK_KINDS } from '@swupgn/format';
import { DamageSourceType, DefeatSourceType, ExhaustSourceType } from '../../IDamageOrDefeatSource';
import type { AbilityContext } from '../ability/AbilityContext';
import type { Card } from '../card/Card';
import { AbilityType, DeckZoneDestination, EventName, GameEndReason, PhaseName, PlayType, Stage, StandardTriggeredAbilityType, ZoneName } from '../Constants';
import type { GameEvent } from '../event/GameEvent';
import type { Game } from '../Game';
import type { Player } from '../Player';
import type { BlockQueue, BlockRef, IBlockDraft, QueuedBlock } from './BlockQueue';
import { BlockPlace } from './BlockQueue';
import type { BoardProjector } from './BoardProjector';
import { SwuPgnChoice } from './ISwuPgnWriterHooks';
import { plainText } from './plainText';
import { seatIn } from './projectCards';
import type { SwuPgnWriterState } from './SwuPgnWriterState';

/** The kinds whose contract has `group`: blocks of one of them made by one event window share one. */
const groupedKinds: ReadonlySet<string> = new Set(BLOCK_KINDS.filter((kind) => kind.fields.group !== undefined).map((kind) => kind.name));

/** A trigger's name when its ability was declared with one of the standard timings. */
const timingNames: ReadonlyMap<StandardTriggeredAbilityType, string> = new Map([
    [StandardTriggeredAbilityType.OnAttack, 'On Attack'],
    [StandardTriggeredAbilityType.WhenDefeated, 'When Defeated'],
    [StandardTriggeredAbilityType.WhenPlayed, 'When Played'],
    [StandardTriggeredAbilityType.WhenPlayedUsingSmuggle, 'When Played']
]);

/** The timings an event can set off: an ability with several is named for the one that fired. */
const timingsOfEvent: ReadonlyMap<string, readonly StandardTriggeredAbilityType[]> = new Map<string, readonly StandardTriggeredAbilityType[]>([
    [EventName.OnAttackDeclared, [StandardTriggeredAbilityType.OnAttack]],
    [EventName.OnCardDefeated, [StandardTriggeredAbilityType.WhenDefeated]],
    [EventName.OnCardPlayed, [StandardTriggeredAbilityType.WhenPlayed, StandardTriggeredAbilityType.WhenPlayedUsingSmuggle]]
]);

const playHow: ReadonlyMap<string, string> = new Map<string, string>([
    [PlayType.Smuggle, 'smuggle'],
    [PlayType.Plot, 'plot'],
    [PlayType.Piloting, 'piloting']
]);

const gameEndHow: ReadonlyMap<string, string> = new Map<string, string>([
    [GameEndReason.GameRules, 'base'],
    [GameEndReason.Concede, 'concede'],
    [GameEndReason.Timeout, 'timeout']
]);

/** The zones whose cards the other seat does not see. */
const hiddenZones: ReadonlySet<string> = new Set<string>([ZoneName.Hand, ZoneName.Resource, ZoneName.Deck]);

/** How deep a chain of abilities inside abilities is followed when looking for the enclosing block. */
const maxScopeDepth = 32;

/** The blocks of one kind that one event window makes from several events: one occurrence each (SPEC §22.4). */
interface IGroup {
    kind: string;
    context: AbilityContext | null;

    /** What sets this occurrence apart from another of the same kind and context in the window. */
    key: readonly unknown[];
    draft: IBlockDraft;
    place: BlockPlace;
    events: GameEvent[];

    /** The parent, when it is not the block enclosing `context`. */
    parent?: QueuedBlock | null;

    /** The parent, when it is another occurrence of this window. */
    parentGroup?: IGroup;

    /** The parent, when `context` has no enclosing block. */
    fallbackParent?: QueuedBlock | null;

    /** The block whose parent is this one's too, when `context` has no enclosing block. */
    sibling?: QueuedBlock;
    block?: QueuedBlock;
}

function isCard(value: unknown): value is Card {
    return typeof value === 'object' && value !== null && typeof (value as { isCard?: unknown }).isCard === 'function' && (value as Card).isCard();
}

function isPlayer(value: unknown): value is Player {
    return typeof value === 'object' && value !== null && typeof (value as { isPlayer?: unknown }).isPlayer === 'function' && (value as Player).isPlayer();
}

/** The cards in an event's field. A Credit or the Force is a card to the engine and a seat's attribute in the format: never one of them. */
function cardsIn(value: unknown): Card[] {
    const isEntityCard = (item: unknown): item is Card => isCard(item) && !item.isCreditToken() && !item.isForceToken();
    if (Array.isArray(value)) {
        return (value as unknown[]).filter(isEntityCard);
    }
    return isEntityCard(value) ? [value] : [];
}

/** An event's own field: the events are untyped bags, so every read is checked where it is used. */
function field(event: GameEvent, name: string): unknown {
    return Reflect.get(event, name);
}

function numberField(event: GameEvent, name: string): number | undefined {
    const value = field(event, name);
    return typeof value === 'number' ? value : undefined;
}

function objectField(event: GameEvent, name: string): Record<string, unknown> | undefined {
    const value = field(event, name);
    return typeof value === 'object' && value !== null ? value as Record<string, unknown> : undefined;
}

/**
 * Turns what the engine does into the blocks of SPEC §13: it is told each event window's resolved events, and the few
 * things that raise no event (a pass, a mulligan decision, a choice, the end of the game), and queues a block for each
 * occurrence of a registered kind. It writes nothing itself: the queue puts the blocks among a flush's records.
 *
 * A block's parent is the block of what caused it: the triggering event's for a trigger, else the block of the
 * ability, play or attack whose resolution raised the event. Abilities are told apart by their contexts, and an
 * ability resolving inside another (a card played by an ability, a "then" step) is linked to it when it starts.
 */
export class BlockRecorder {
    /** The block of the play, deploy, attack, ability or trigger a context resolves. */
    private scopes = new WeakMap<AbilityContext, QueuedBlock>();

    /** The context whose resolution a context began inside. */
    private outers = new WeakMap<AbilityContext, AbilityContext>();
    private eventBlocks = new WeakMap<GameEvent, QueuedBlock>();
    private attackBlocks = new WeakMap<object, QueuedBlock>();

    /** The block of the damage each card last took: a defeat by damage that the game itself carries out belongs where that damage does. */
    private lastDamage = new WeakMap<Card, QueuedBlock>();

    /** Blocks of costs paid for a card before the play that they belong to is written. */
    private heldCosts = new WeakMap<AbilityContext, QueuedBlock[]>();

    /** The hand each seat put back for its mulligan, until the shuffle that names it. */
    private readonly mulliganCards = new Map<Player, Card[]>();

    /** The cards exhausted or readied since the last event resolved: the events that exhaust or ready resources name none. */
    private exhaustChanges: Card[] = [];
    private resourceChanges = new WeakMap<GameEvent, Card[]>();

    /** The cards an ability's discard picked at random. */
    private randomDiscards = new WeakMap<AbilityContext, Card[]>();

    /** The group of each seat's triggers in a trigger window where more than one waited, and the group of each of them. */
    private triggerWindows = new WeakMap<object, Map<Player, number | null>>();
    private triggerGroups = new WeakMap<AbilityContext, number>();
    private flushWanted = false;

    public constructor(
        private readonly game: Game,
        private readonly state: SwuPgnWriterState,
        private readonly projector: BoardProjector,
        private readonly queue: BlockQueue
    ) {}

    /** Whether any block waits to be written. */
    public get pending(): boolean {
        return this.queue.pending;
    }

    /** Whether a block was queued that the next settled event window must flush; asking clears it. */
    public takeFlushWanted(): boolean {
        const wanted = this.flushWanted;
        this.flushWanted = false;
        return wanted;
    }

    /**
     * The game state was restored for a rollback: the waiting blocks are stale. Written blocks stay known, and the queue
     * tells which still stand. The engine runs the pipeline again from the restored point straight after, and the
     * blocks that queues are kept.
     */
    public onRestored(): void {
        this.queue.clear();
        this.mulliganCards.clear();
        this.exhaustChanges = [];
        this.flushWanted = false;
    }

    public reset(): void {
        this.queue.reset();
        this.scopes = new WeakMap();
        this.outers = new WeakMap();
        this.eventBlocks = new WeakMap();
        this.attackBlocks = new WeakMap();
        this.heldCosts = new WeakMap();
        this.lastDamage = new WeakMap();
        this.resourceChanges = new WeakMap();
        this.randomDiscards = new WeakMap();
        this.triggerWindows = new WeakMap();
        this.triggerGroups = new WeakMap();
        this.mulliganCards.clear();
        this.exhaustChanges = [];
        this.flushWanted = false;
    }

    // ---------------------------------------------------------------- what raises no event

    public onPassed(player: Player): void {
        const p = this.seat(player);
        if (p !== undefined) {
            this.queue.add({ kind: 'pass', p }, BlockPlace.AfterMoves);
        }
    }

    public onMulliganDecided(player: Player, mulligan: boolean): void {
        const p = this.seat(player);
        if (p === undefined) {
            return;
        }
        const hand = mulligan ? [...player.hand] : [];
        if (mulligan) {
            this.mulliganCards.set(player, hand);
        }
        this.queue.add({ kind: 'mulligan', p, amount: hand.length }, BlockPlace.AfterMoves);
    }

    public onGameEnded(): void {
        const draft: IBlockDraft = { kind: 'gameEnd' };
        const winners = this.game.winnerNames;
        if (winners.length === 1) {
            const p = this.seat(this.game.getPlayers().find((player) => player.name === winners[0]) ?? null);
            if (p !== undefined) {
                draft.p = p;
            }
        }
        const how = gameEndHow.get(this.game.gameEndReason ?? '');
        if (how !== undefined) {
            draft.how = how;
        }
        // a cost that ended the game was paid for a play that never comes: written now, before the end
        this.queue.stopWaiting();
        this.queue.add(draft, BlockPlace.AfterMoves);
        this.flushWanted = true;
    }

    public onChoice(context: AbilityContext, player: Player, choice: SwuPgnChoice, value: string): void {
        const p = this.seat(player);
        if (p === undefined) {
            return;
        }
        const src = this.sourceOf(context);
        const parent = this.enclosing(context);
        if (choice === SwuPgnChoice.Name) {
            if (src !== undefined) {
                this.queue.add({ kind: 'name', p, src, text: value, parent }, BlockPlace.BeforeMoves);
            }
            return;
        }
        // what the game does not announce, made for an ability of a card the other seat cannot see (a card in a hand
        // or face down), is not an event both seats observe (W-54): no block
        const announced = choice === SwuPgnChoice.Mode || choice === SwuPgnChoice.Number;
        if (!announced && src !== undefined && hiddenZones.has(src.zoneName)) {
            return;
        }
        const draft: IBlockDraft = { kind: 'choice', p, src, parent };
        if (choice !== SwuPgnChoice.Decline && !this.scopes.has(context) && this.willAnnounce(context)) {
            // made while the ability's targets are chosen, before it is announced: it waits for the ability's block,
            // within this step group, and is its child, not a child of the play or attack the ability resolves inside
            draft.waitFor = () => this.scopes.has(context);
            draft.waitLimit = 0;
            draft.finalize = (late) => {
                late.parent = this.scopes.get(context) ?? late.parent ?? null;
            };
        }
        switch (choice) {
            case SwuPgnChoice.Number: {
                const amount = Number(value);
                if (Number.isSafeInteger(amount)) {
                    draft.amount = amount;
                }
                break;
            }
            case SwuPgnChoice.Mode:
            case SwuPgnChoice.Select:
                // the label is the card's own words for the option, and which one was chosen is announced to both
                // seats as the ability resolves; a source the other seat cannot see wrote no block above
                draft.text = plainText(value);
                break;
            case SwuPgnChoice.Decline:
                draft.text = 'No';
                break;
            default:
                // a pick the game hides: that a choice was made is public, what was picked is not
                break;
        }
        this.queue.add(draft, BlockPlace.BeforeMoves);
    }

    /** A discard from a hand that no event describes in full: from an empty hand, or of cards picked at random. */
    public onHandDiscard(context: AbilityContext, player: Player, cards: readonly Card[]): void {
        if (cards.length > 0) {
            this.randomDiscards.set(context, [...(this.randomDiscards.get(context) ?? []), ...cards]);
            return;
        }
        // a seat told to discard from an empty hand has still discarded (CR 1.14.6)
        const p = this.seat(player);
        if (p !== undefined) {
            const draft: IBlockDraft = { kind: 'discard', p, amount: 0, parent: this.enclosing(context) };
            const src = this.sourceOf(context);
            if (src !== undefined) {
                draft.src = src;
            }
            this.put(draft, BlockPlace.AfterMoves);
        }
    }

    /** A choice the game itself asks for, outside any ability: a player, or which of two units goes first. */
    public onChosen(player: Player, chosen: Card | Player, options: readonly Card[]): void {
        const p = this.seat(player);
        const target: BlockRef | undefined = isPlayer(chosen) ? this.seat(chosen) : chosen;
        if (p === undefined || target === undefined) {
            return;
        }
        const draft: IBlockDraft = { kind: 'choice', p, targets: [target] };
        if (options.length > 0) {
            draft.options = [...options];
        }
        // the order of combat damage is chosen inside its attack
        const attack: unknown = isCard(chosen) ? this.game.currentAttack : null;
        if (typeof attack === 'object' && attack !== null) {
            draft.parent = this.attackBlocks.get(attack) ?? null;
        }
        this.queue.add(draft, BlockPlace.BeforeMoves);
    }

    /** The triggers of one seat that waited together share a group, in the order the seat resolves them. */
    public onTriggerPicked(window: object, context: AbilityContext, waiting: number): void {
        let groups = this.triggerWindows.get(window);
        if (groups === undefined) {
            groups = new Map();
            this.triggerWindows.set(window, groups);
        }
        let group = groups.get(context.player);
        if (group === undefined) {
            group = waiting > 1 ? this.state.takeGroup() : null;
            groups.set(context.player, group);
        }
        if (group !== null) {
            this.triggerGroups.set(context, group);
        }
    }

    public onExhaustedChanged(card: Card): void {
        this.exhaustChanges.push(card);
    }

    /** An event's handler has run: the cards it exhausted or readied are the ones that changed since the event before it. */
    public onEventResolved(event: GameEvent): void {
        if (this.exhaustChanges.length === 0) {
            return;
        }
        if (event.name === EventName.OnExhaustResources || event.name === EventName.OnReadyResources) {
            this.resourceChanges.set(event, this.exhaustChanges);
        }
        this.exhaustChanges = [];
    }

    /**
     * A delayed effect resolves: a trigger of the card that created it, which encloses what it does, and belongs to
     * the event that fired it when that event has a block (the start of the regroup phase).
     */
    public onDelayedEffect(context: AbilityContext): void {
        const p = this.seat(context.player);
        const src = this.sourceOf(context);
        if (p === undefined || src === undefined) {
            return;
        }
        const draft: IBlockDraft = { kind: 'trigger', p, src };
        const fired: unknown = context.events;
        const cause = Array.isArray(fired) ? fired.map((event: GameEvent) => this.eventBlocks.get(event)).find((block) => block !== undefined) : undefined;
        if (cause !== undefined) {
            draft.parent = cause;
        }
        const block = this.queue.add(draft, BlockPlace.BeforeMoves);
        this.scopes.set(context, block);
    }

    /** The top cards of a deck were shown to a seat through a prompt, with no event. */
    public onDeckCardsViewed(player: Player, cards: readonly Card[]): void {
        const p = this.seat(player);
        if (p !== undefined && cards.length > 0) {
            this.queue.add({ kind: 'look', p, targets: [...cards], amount: cards.length }, BlockPlace.AfterMoves);
        }
    }

    // ---------------------------------------------------------------- event windows

    /** The events an event window resolved, their handlers run. */
    public onEventWindowResolved(events: readonly GameEvent[]): void {
        if (events.length === 0) {
            return;
        }
        for (const event of events) {
            this.open(event);
        }
        const groups: IGroup[] = [];
        const exploited = new Set<Card>();
        for (const event of events) {
            if (event.name === EventName.OnExploitUnits) {
                cardsIn(field(event, 'units')).forEach((card) => exploited.add(card));
            }
        }
        for (const event of events) {
            this.collect(event, groups, exploited);
        }
        this.queueGroups(groups);
    }

    /** The events that begin something others happen inside: they are read first, so the rest of the window finds them. */
    private open(event: GameEvent): void {
        switch (event.name) {
            case EventName.OnAbilityResolverInitiated:
                this.linkToOuter(event.context);
                break;
            case EventName.OnCardAbilityInitiated:
                this.linkToOuter(event.context);
                this.abilityInitiated(event);
                break;
            case EventName.OnCardPlayed:
                this.played(event);
                break;
            case EventName.OnLeaderDeployed:
                this.deployed(event);
                break;
            case EventName.OnAttackDeclared:
                this.attackDeclared(event);
                break;
            case EventName.OnAttackerReplaced:
                this.attackerReplaced(event);
                break;
            case EventName.OnClaimInitiative:
                this.claimed(event, 'initiative');
                break;
            case EventName.OnPlanCounterClaimed:
                this.claimed(event, 'plan');
                break;
            case EventName.OnBlastCounterClaimed:
                this.claimed(event, 'blast');
                break;
            case EventName.OnPhaseStarted:
                if (field(event, 'phase') === PhaseName.Regroup) {
                    // what the start of the regroup phase triggers belongs to it, and is written after it
                    this.eventBlocks.set(event, this.put({ kind: 'regroup' }, BlockPlace.AfterMoves));
                }
                break;
            default:
                break;
        }
    }

    /** Remembers which ability's resolution this context began inside: the resolver that was current when its own was made. */
    private linkToOuter(context: AbilityContext): void {
        if (this.outers.has(context)) {
            return;
        }
        let resolver = this.game.currentAbilityResolver;
        for (let depth = 0; resolver && resolver.context !== context && depth < maxScopeDepth; depth++) {
            resolver = resolver.outerResolver;
        }
        const outer = resolver && resolver.context === context ? resolver.outerResolver : this.game.currentAbilityResolver;
        if (outer && outer.context !== context) {
            this.outers.set(context, outer.context);
        }
    }

    /**
     * The block enclosing what `context` does: its own, or that of the nearest ability it resolves inside. An ability
     * that was never announced because its first part was declined or could not be done, and whose "if you do not"
     * part resolves, is announced here: it did resolve.
     */
    private parentFor(context: AbilityContext | null | undefined): QueuedBlock | null {
        let at = context ?? undefined;
        for (let depth = 0; at !== undefined && depth < maxScopeDepth; depth++) {
            const block = this.scopes.get(at) ?? (depth > 0 ? this.announce(at) : undefined);
            if (block !== undefined) {
                return block;
            }
            at = this.outers.get(at);
        }
        return null;
    }

    /**
     * `parentFor`, and for a context that is linked to no block (one a game system made for part of an ability), the
     * block of the ability that is resolving now: what happens while it resolves happens inside it.
     */
    private enclosing(context: AbilityContext | null | undefined): QueuedBlock | null {
        const linked = this.parentFor(context);
        if (linked !== null || !context || !isCard(context.source)) {
            return linked;
        }
        let resolver = this.game.currentAbilityResolver;
        for (let depth = 0; resolver && depth < maxScopeDepth; depth++) {
            if (resolver.context !== context) {
                const block = this.scopes.get(resolver.context) ?? this.announce(resolver.context);
                if (block !== undefined) {
                    return block;
                }
            }
            resolver = resolver.outerResolver;
        }
        return null;
    }

    private abilityInitiated(event: GameEvent): void {
        const context = event.context;
        if (this.scopes.has(context)) {
            return;
        }
        const triggering: unknown = context.isTriggered() ? context.event : undefined;
        const cause = typeof triggering === 'object' && triggering !== null && !Array.isArray(triggering) ? this.eventBlocks.get(triggering as GameEvent) : undefined;
        this.announce(context, cardsIn(field(event, 'card'))[0], cause);
    }

    /**
     * Queues the `trigger` or `ability` block of the card ability `context` resolves and makes it the context's block;
     * undefined when the ability gets none (an event card's own ability resolves inside its play, a replacement effect
     * inside what it replaces).
     */
    private announce(context: AbilityContext, card: Card | undefined = this.sourceOf(context), cause?: QueuedBlock): QueuedBlock | undefined {
        const ability = context.ability;
        const src = card;
        const p = this.seat(context.player);
        if (!ability || src === undefined || p === undefined || !ability.isCardAbility()) {
            return undefined;
        }
        let kind: string;
        if (ability.type === AbilityType.Triggered) {
            kind = 'trigger';
        } else if (ability.type === AbilityType.Action) {
            kind = 'ability';
        } else {
            return undefined;
        }
        // a trigger belongs to what caused it; anything else to the ability it resolves inside
        const draft: IBlockDraft = { kind, p, src, ability: ability.abilityIdentifier, parent: (kind === 'trigger' ? cause : undefined) ?? this.parentFor(this.outers.get(context)) };
        const via = ability.gainAbilitySource;
        if (isCard(via) && via !== src) {
            draft.via = via;
        }
        const group = kind === 'trigger' ? this.triggerGroups.get(context) : undefined;
        if (group !== undefined) {
            draft.group = group;
        }
        const text = kind === 'trigger' ? this.triggerName(ability, this.firedBy(context)) : (ability.isEpicAction ? 'Epic Action' : plainText(ability.getTitle()));
        if (typeof text === 'string' && text.length > 0) {
            draft.text = text;
        }
        // the targets may be chosen, and the cost paid, after the ability is announced
        draft.finalize = (late) => {
            const targets = this.targetsOf(context);
            if (targets.length > 0) {
                late.targets = targets;
            }
            const paid: unknown = context.costs?.resources;
            if (late.kind === 'ability' && typeof paid === 'number') {
                late.amount = paid;
            }
        };
        // written by the flush of what it does first, ahead of that flush's moves; announcing it changes no board
        const block = this.queue.add(draft, BlockPlace.BeforeMoves);
        this.scopes.set(context, block);
        return block;
    }

    /** Whether the ability of `context` is still being resolved: its resolver is the current one or encloses it. */
    private isResolving(context: AbilityContext): boolean {
        let resolver = this.game.currentAbilityResolver;
        for (let depth = 0; resolver && depth < maxScopeDepth; depth++) {
            if (resolver.context === context) {
                return true;
            }
            resolver = resolver.outerResolver;
        }
        return false;
    }

    /** Whether the ability `context` resolves will get a `trigger` or `ability` block once it is initiated. */
    private willAnnounce(context: AbilityContext): boolean {
        const ability = context.ability;
        return !!ability && ability.isCardAbility() && (ability.type === AbilityType.Triggered || ability.type === AbilityType.Action);
    }

    /** The name of the event that set a triggered ability off. */
    private firedBy(context: AbilityContext): string | undefined {
        const triggering: unknown = context.isTriggered() ? context.event : undefined;
        const name: unknown = typeof triggering === 'object' && triggering !== null ? Reflect.get(triggering, 'name') : undefined;
        return typeof name === 'string' ? name : undefined;
    }

    private triggerName(ability: unknown, firedBy?: string): string | undefined {
        const named = ability as { abilityIdentifier?: unknown; keyword?: unknown; standardTriggerTypes?: unknown };
        const fromId = typeof named.abilityIdentifier === 'string' ? (/_keyword_([a-z]+)_/).exec(named.abilityIdentifier)?.[1] : undefined;
        const keyword = fromId ?? (typeof named.keyword === 'string' ? named.keyword : undefined);
        if (keyword !== undefined && keyword.length > 0) {
            return keyword.charAt(0).toUpperCase() + keyword.slice(1);
        }
        const all = Array.isArray(named.standardTriggerTypes) ? named.standardTriggerTypes as StandardTriggeredAbilityType[] : [];
        const fired = firedBy === undefined ? undefined : timingsOfEvent.get(firedBy);
        const matching = fired === undefined ? [] : all.filter((timing) => fired.includes(timing));
        for (const timing of matching.length > 0 ? matching : all) {
            const name = timingNames.get(timing);
            if (name !== undefined) {
                return name;
            }
        }
        return undefined;
    }

    /** What an ability was used on: every card and player its context holds as a target. */
    private targetsOf(context: AbilityContext): BlockRef[] {
        const refs: BlockRef[] = [];
        const add = (value: unknown): void => {
            if (Array.isArray(value)) {
                (value as unknown[]).forEach(add);
            } else if (isCard(value)) {
                if (!refs.includes(value)) {
                    refs.push(value);
                }
            } else if (isPlayer(value)) {
                const seat = this.seat(value);
                if (seat !== undefined && !refs.includes(seat)) {
                    refs.push(seat);
                }
            }
        };
        add(context.target);
        if (context.targets) {
            Object.values(context.targets).forEach(add);
        }
        return refs;
    }

    private played(event: GameEvent): void {
        const context = event.context;
        const src = cardsIn(field(event, 'card'))[0];
        const p = this.seat(field(event, 'player') ?? context.player);
        if (src === undefined || p === undefined) {
            return;
        }
        const costs = objectField(event, 'costs');
        const paid = costs?.resources;
        const draft: IBlockDraft = { kind: 'play', p, src, amount: typeof paid === 'number' ? paid : 0, parent: this.parentFor(this.outers.get(context)) };
        const host = cardsIn(field(event, 'attachTarget'));
        if (host.length > 0) {
            draft.targets = host;
        }
        const permission: unknown = (context.ability as { playPermission?: { source?: unknown } } | undefined)?.playPermission?.source;
        if (isCard(permission) && permission !== src) {
            draft.via = permission;
        }
        const how = playHow.get(String(field(event, 'playType')));
        if (how !== undefined) {
            draft.how = how;
        }
        // the costs paid some other way came first: they follow the play as its children
        const held = this.heldCosts.get(context) ?? [];
        this.heldCosts.delete(context);
        const block = this.put(draft, BlockPlace.AfterMoves, held[0] ?? null);
        for (const cost of held) {
            cost.draft.parent = block;
        }
        this.scopes.set(context, block);
        this.eventBlocks.set(event, block);
    }

    private deployed(event: GameEvent): void {
        const context = event.context;
        const src = cardsIn(field(event, 'card'))[0];
        const p = this.seat(field(event, 'player') ?? context.player);
        if (src === undefined || p === undefined) {
            return;
        }
        const host = cardsIn(field(event, 'leaderAttachTarget'));
        const announced = this.scopes.get(context);
        if (announced !== undefined && announced.draft.kind === 'ability' && announced.draft.src === src && this.queue.isWaiting(announced)) {
            // the leader's own deploy action: its announcement becomes the deploy block
            const draft = announced.draft;
            draft.kind = 'deploy';
            draft.finalize = undefined;
            delete draft.ability;
            delete draft.text;
            delete draft.via;
            delete draft.amount;
            delete draft.targets;
            if (host.length > 0) {
                draft.targets = host;
            }
            announced.place = BlockPlace.AfterMoves;
            this.flushWanted = true;
            this.eventBlocks.set(event, announced);
            return;
        }
        const draft: IBlockDraft = { kind: 'deploy', p, src, parent: this.parentFor(context) };
        if (host.length > 0) {
            draft.targets = host;
        }
        this.eventBlocks.set(event, this.put(draft, BlockPlace.AfterMoves));
    }

    private attackDeclared(event: GameEvent): void {
        const context = event.context;
        const attack = objectField(event, 'attack');
        if (attack === undefined) {
            return;
        }
        const src = cardsIn(attack.attacker)[0];
        const p = this.seat(attack.attackingPlayer ?? context.player);
        const targets = typeof attack.getAllTargets === 'function' ? cardsIn((attack as { getAllTargets: () => unknown }).getAllTargets()) : [];
        if (src === undefined || p === undefined || targets.length === 0) {
            return;
        }
        const draft: IBlockDraft = { kind: 'attack', p, src, targets, parent: this.parentFor(this.outers.get(context)) };
        const via: unknown = (context.ability as { initiateAttackSource?: unknown } | undefined)?.initiateAttackSource;
        if (isCard(via) && via !== src) {
            draft.via = via;
        }
        const block = this.put(draft, BlockPlace.AfterMoves);
        this.attackBlocks.set(attack, block);
        this.scopes.set(context, block);
        this.eventBlocks.set(event, block);
    }

    /** The attack that goes on with a new attacker is a second attack block, a child of the first. */
    private attackerReplaced(event: GameEvent): void {
        const attack = objectField(event, 'attack');
        const src = cardsIn(field(event, 'card'))[0];
        if (attack === undefined || src === undefined) {
            return;
        }
        const first = this.attackBlocks.get(attack);
        const p = this.seat(attack.attackingPlayer ?? event.context.player);
        const targets = typeof attack.getAllTargets === 'function' ? cardsIn((attack as { getAllTargets: () => unknown }).getAllTargets()) : [];
        if (p === undefined || targets.length === 0) {
            return;
        }
        const block = this.put({ kind: 'attack', p, src, targets, parent: first ?? null }, BlockPlace.AfterMoves);
        this.attackBlocks.set(attack, block);
        this.eventBlocks.set(event, block);
    }

    private claimed(event: GameEvent, kind: string): void {
        const p = this.seat(field(event, 'player') ?? event.context.player);
        if (p === undefined) {
            return;
        }
        const draft: IBlockDraft = { kind, p };
        if (kind === 'initiative') {
            const src = this.sourceOf(event.context);
            if (src !== undefined) {
                draft.src = src;
                draft.parent = this.parentFor(event.context);
            }
        }
        const block = this.put(draft, BlockPlace.AfterMoves);
        this.eventBlocks.set(event, block);
        if (kind !== 'initiative') {
            // the draw, the card put under the deck and the damage that follow are its children
            this.scopes.set(event.context, block);
        }
    }

    /** One resolved event, added to the occurrence it belongs to. */
    private collect(event: GameEvent, groups: IGroup[], exploited: ReadonlySet<Card>): void {
        const context = event.context;
        const src = this.sourceOf(context);
        const card = cardsIn(field(event, 'card'))[0];
        switch (event.name) {
            case EventName.OnDamageDealt:
                this.damage(event, groups);
                break;
            case EventName.OnDamageHealed: {
                const amount = numberField(event, 'damageHealed');
                const p = this.seat(context.player);
                if (card !== undefined && src !== undefined && p !== undefined && amount !== undefined && amount > 0) {
                    this.group(groups, 'heal', context, [amount], event, () => ({ kind: 'heal', p, src, amount })).draft.targets.push(card);
                }
                break;
            }
            case EventName.OnCardDefeated:
                this.defeat(event, groups, exploited);
                break;
            case EventName.OnCardCaptured: {
                const captor = cardsIn(field(event, 'captor'))[0];
                const p = captor === undefined ? undefined : this.seat(captor.controller);
                if (card !== undefined && captor !== undefined && p !== undefined) {
                    const made = this.group(groups, 'capture', context, [captor], event, () => ({ kind: 'capture', p, src: captor }));
                    if (src !== undefined && src !== captor) {
                        made.draft.via = src;
                    }
                    made.draft.targets.push(card);
                }
                break;
            }
            case EventName.OnRescue: {
                const p = card === undefined ? undefined : this.seat(card.owner);
                if (card !== undefined && p !== undefined) {
                    this.group(groups, 'rescue', context, [p], event, () => ({ kind: 'rescue', p, src })).draft.targets.push(card);
                }
                break;
            }
            case EventName.OnTakeControl: {
                const p = this.seat(field(event, 'newController'));
                if (card !== undefined && p !== undefined) {
                    this.group(groups, 'control', context, [p], event, () => ({ kind: 'control', p, src })).draft.targets.push(card);
                }
                break;
            }
            case EventName.OnCardMoved:
                if (card !== undefined) {
                    this.moved(event, card, groups);
                }
                break;
            case EventName.OnCardExhausted: {
                const source = objectField(event, 'exhaustSource');
                const p = this.seat(context.player);
                if (card !== undefined && src !== undefined && p !== undefined && source?.type === ExhaustSourceType.Ability && context.stage !== Stage.Cost) {
                    this.group(groups, 'exhaust', context, [], event, () => ({ kind: 'exhaust', p, src })).draft.targets.push(card);
                }
                break;
            }
            case EventName.OnCardReadied: {
                const p = this.seat(context.player);
                if (card !== undefined && src !== undefined && p !== undefined && context.stage !== Stage.Cost) {
                    this.group(groups, 'ready', context, [], event, () => ({ kind: 'ready', p, src })).draft.targets.push(card);
                }
                break;
            }
            case EventName.OnExhaustResources:
            case EventName.OnReadyResources: {
                // the resources an ability exhausts or readies: the event names how many, the cards are the ones that changed
                const exhausts = event.name === EventName.OnExhaustResources;
                const kind = exhausts ? 'exhaust' : 'ready';
                const owner = field(event, 'player');
                const p = this.seat(context.player);
                const cards = (this.resourceChanges.get(event) ?? []).filter((changed) =>
                    changed.zoneName === ZoneName.Resource && changed.controller === owner && Reflect.get(changed, 'exhausted') === exhausts
                );
                if (cards.length > 0 && src !== undefined && p !== undefined && context.stage !== Stage.Cost) {
                    const made = this.group(groups, kind, context, [], event, () => ({ kind, p, src }));
                    made.draft.targets.push(...cards.filter((changed) => !made.draft.targets.includes(changed)));
                }
                break;
            }
            case EventName.OnEntireHandDiscarded: {
                // a hand with no card in it: the seat has still discarded (CR 1.14.6), and no card's event says so
                const p = this.seat(field(event, 'player'));
                if (p !== undefined) {
                    this.group(groups, 'discard', context, [p, undefined], event, () => ({ kind: 'discard', p, src, amount: 0 }));
                }
                break;
            }
            case EventName.OnTokensCreated: {
                const tokens = cardsIn(field(event, 'generatedTokens'));
                const p = this.seat(field(event, 'player') ?? tokens[0]?.controller);
                if (tokens.length > 0 && p !== undefined) {
                    const made = this.group(groups, 'token', context, [p], event, () => ({ kind: 'token', p, src, amount: 0 }));
                    made.draft.targets.push(...tokens);
                    made.draft.amount = made.draft.targets.length;
                }
                break;
            }
            case EventName.OnCardsDrawn: {
                const cards = cardsIn(field(event, 'cards'));
                const drawn = cards.length > 0 ? cards : cardsIn(card);
                const p = this.seat(field(event, 'player'));
                if (drawn.length > 0 && p !== undefined) {
                    const made = this.group(groups, 'draw', context, [p], event, () => ({ kind: 'draw', p, src, amount: 0 }));
                    made.draft.targets.push(...drawn);
                    made.draft.amount = made.draft.targets.length;
                }
                break;
            }
            case EventName.OnCardDiscarded: {
                const p = card === undefined ? undefined : this.seat(card.owner);
                if (card !== undefined && p !== undefined) {
                    const how = this.pickedAtRandom(context, card) ? 'random' : undefined;
                    const made = this.group(groups, 'discard', context, [p, how], event, () => this.withHow({ kind: 'discard', p, src, amount: 0 }, how));
                    made.draft.targets.push(card);
                    made.draft.amount = made.draft.targets.length;
                    // the seat that chose it from another seat's hand
                    const by = this.seat(context.player);
                    if (by !== undefined && by !== p && how === undefined && this.projector.lastZoneOf(card) === 'hand' && this.targetsOf(context).includes(card)) {
                        made.draft.by = by;
                    }
                }
                break;
            }
            case EventName.OnCardResourced: {
                const p = this.seat(field(event, 'resourceControllingPlayer') ?? card?.controller);
                if (card !== undefined && p !== undefined) {
                    // named while the card is still where both seats or its owner knew it (W-66)
                    const made = this.group(groups, 'resource', context, [p], event, () => ({ kind: 'resource', p, src, amount: 0 }), BlockPlace.BeforeMoves);
                    made.draft.targets.push(card);
                    made.draft.amount = made.draft.targets.length;
                }
                break;
            }
            case EventName.OnDeckSearch: {
                const viewed = cardsIn(field(event, 'viewedCards'));
                const p = this.seat(field(event, 'player') ?? context.player);
                if (src !== undefined && p !== undefined) {
                    const made = this.group(groups, 'search', context, [event], event, () => ({ kind: 'search', p, src, options: viewed, amount: viewed.length }));
                    // the cards are chosen at a later decision
                    made.draft.waitFor = () => field(event, 'selectedCards') !== undefined;
                    made.draft.finalize = (late) => {
                        const chosen = cardsIn(field(event, 'selectedCards'));
                        late.targets = chosen;
                    };
                }
                break;
            }
            case EventName.OnLookAtCard: {
                const cards = cardsIn(field(event, 'cards'));
                const p = this.seat(field(event, 'viewer') ?? context.player);
                if (cards.length > 0 && p !== undefined) {
                    this.group(groups, 'look', context, [event], event, () => ({ kind: 'look', p, src, amount: cards.length })).draft.targets.push(...cards);
                }
                break;
            }
            case EventName.OnCardRevealed: {
                // shown to both seats at once: one look for each
                const cards = cardsIn(field(event, 'cards'));
                if (cards.length > 0) {
                    for (const p of [1, 2] as const) {
                        this.group(groups, 'look', context, [event, p], event, () => ({ kind: 'look', p, src, amount: cards.length })).draft.targets.push(...cards);
                    }
                }
                break;
            }
            case EventName.OnDeckShuffled: {
                const players = field(event, 'player');
                for (const player of Array.isArray(players) ? players as unknown[] : [players]) {
                    const p = this.seat(player);
                    if (p !== undefined && isPlayer(player)) {
                        const back = this.mulliganCards.get(player) ?? [];
                        this.mulliganCards.delete(player);
                        const made = this.group(groups, 'shuffle', context, [p], event, () => ({ kind: 'shuffle', p, src, amount: 0 }));
                        made.draft.targets.push(...back);
                        made.draft.amount = made.draft.targets.length;
                    }
                }
                break;
            }
            default:
                break;
        }
    }

    private damage(event: GameEvent, groups: IGroup[], prevented = false): IGroup | null {
        const context = event.context;
        const card = cardsIn(field(event, 'card'))[0];
        const source = objectField(event, 'damageSource');
        const amount = prevented ? 0 : (numberField(event, 'damageDealt') ?? numberField(event, 'amount'));
        if (card === undefined || amount === undefined) {
            return null;
        }
        const byAttack = source?.type === DamageSourceType.Attack;
        const src = byAttack ? cardsIn(source.damageDealtBy)[0] : cardsIn(source?.card)[0];
        // the seat whose card dealt it: in combat each unit's own controller, whoever attacked
        const p = src === undefined ? undefined : this.seat(byAttack ? src.controller : (source?.controller ?? source?.player ?? context.player));
        const indirect = field(event, 'isIndirect') === true;
        const how = indirect ? 'indirect' : (byAttack ? (source.isOverwhelmDamage === true ? 'excess' : 'combat') : undefined);
        const made = this.group(groups, 'damage', context, [src, how, amount], event, () => {
            const draft: IBlockDraft = { kind: 'damage', src, amount };
            if (p !== undefined) {
                draft.p = p;
            }
            if (how !== undefined) {
                draft.how = how;
            }
            const ability = this.sourceOf(context);
            if (!byAttack && src !== undefined && ability !== undefined && ability !== src) {
                draft.via = ability;
            }
            if (indirect) {
                // the damaged seat divides it, unless an effect gives that to the seat that dealt it
                const divider = context.player?.assignIndirectDamageDealtToOpponents() ? context.player : card.controller;
                const by = this.seat(divider);
                if (by !== undefined) {
                    draft.by = by;
                }
            }
            return draft;
        });
        if (byAttack && typeof source.attack === 'object' && source.attack !== null) {
            made.parent = this.attackBlocks.get(source.attack) ?? undefined;
        }
        if (!made.draft.targets.includes(card)) {
            made.draft.targets.push(card);
        }
        return made;
    }

    private defeat(event: GameEvent, groups: IGroup[], exploited: ReadonlySet<Card>): void {
        const context = event.context;
        const card = cardsIn(field(event, 'card'))[0];
        if (card === undefined) {
            return;
        }
        const source = objectField(event, 'defeatSource');
        let how: string | undefined;
        let src: Card | undefined;
        switch (source?.type) {
            case DefeatSourceType.Attack:
                how = 'damage';
                src = cardsIn(source.damageDealtBy)[0];
                break;
            case DefeatSourceType.NonCombatDamage:
                how = 'damage';
                src = cardsIn(source.card)[0];
                break;
            case DefeatSourceType.UniqueRule:
                how = 'unique';
                break;
            case DefeatSourceType.Ability:
                how = context.stage === Stage.Cost || exploited.has(card) ? 'cost' : 'effect';
                src = cardsIn(source.card)[0] ?? this.sourceOf(context);
                break;
            default:
                break;
        }
        const p = source === undefined || source.type === DefeatSourceType.FrameworkEffect ? undefined : this.seat(source.player);
        // a Shield defeated in place of damage: the damage is a block of amount 0, written first, and this defeat its child
        const replaced = event.replacesEvent;
        const prevented = replaced !== undefined && replaced.name === EventName.OnDamageDealt ? this.damage(replaced, groups, true) : null;
        const made = this.group(groups, 'defeat', context, [how, src, p, prevented], event, () => {
            const draft: IBlockDraft = { kind: 'defeat', src };
            if (p !== undefined) {
                draft.p = p;
            }
            if (how !== undefined) {
                draft.how = how;
            }
            return draft;
        });
        made.draft.targets.push(card);
        if (prevented !== null) {
            made.parentGroup = prevented;
        } else if (how === 'damage') {
            // the game defeats it once the damage is counted: a sibling of that damage, under the attack or the ability
            const attack: unknown = source?.type === DefeatSourceType.Attack ? source.attack : undefined;
            made.fallbackParent = typeof attack === 'object' && attack !== null ? this.attackBlocks.get(attack) : undefined;
            made.sibling = this.lastDamage.get(card);
        }
    }

    /** A card moved by an effect: back to a hand, onto or under a deck, or shuffled into one. */
    private moved(event: GameEvent, card: Card, groups: IGroup[]): void {
        const context = event.context;
        const src = this.sourceOf(context);
        const p = this.seat(card.owner);
        const destination = field(event, 'destination');
        if (p === undefined) {
            return;
        }
        if (destination === ZoneName.Hand) {
            // a card that comes from a deck is drawn or searched for, never returned
            const from = this.projector.lastZoneOf(card);
            if (from !== undefined && from !== 'deck' && from !== 'hand') {
                const how = this.pickedAtRandom(context, card) ? 'random' : undefined;
                const made = this.group(groups, 'return', context, [p, how], event, () => this.withHow({ kind: 'return', p, src, amount: 0 }, how), BlockPlace.BeforeMoves);
                made.draft.targets.push(card);
                made.draft.amount = made.draft.targets.length;
            }
            return;
        }
        if (field(event, 'shuffle') === true) {
            const made = this.group(groups, 'shuffle', context, [p], event, () => ({ kind: 'shuffle', p, src, amount: 0 }));
            made.draft.targets.push(card);
            made.draft.amount = made.draft.targets.length;
            return;
        }
        if (destination === DeckZoneDestination.DeckTop || destination === DeckZoneDestination.DeckBottom) {
            if (this.mulliganCards.get(card.owner)?.includes(card)) {
                // a hand put back for a mulligan is named by the shuffle that follows
                return;
            }
            const how = destination === DeckZoneDestination.DeckTop ? 'top' : 'bottom';
            const made = this.group(groups, 'deck', context, [p, how], event, () => ({ kind: 'deck', p, src, amount: 0, how }));
            made.draft.targets.push(card);
            made.draft.amount = made.draft.targets.length;
        }
    }

    /** Whether the ability picked the card at random: by its own discard, or through a random selection. */
    private pickedAtRandom(context: AbilityContext | null | undefined, card: Card): boolean {
        if (!context) {
            return false;
        }
        const selection: unknown = (context.targets as Record<string, unknown> | undefined)?.randomTarget;
        const selected = Array.isArray(selection) ? selection as unknown[] : [selection];
        return selected.includes(card) || this.randomDiscards.get(context)?.includes(card) === true;
    }

    private withHow(draft: IBlockDraft, how: string | undefined): IBlockDraft {
        if (how !== undefined) {
            draft.how = how;
        }
        return draft;
    }

    /** The occurrence an event belongs to: the one already begun in this window with the same kind, context and key, or a new one. */
    private group(
        groups: IGroup[],
        kind: string,
        context: AbilityContext | null,
        key: readonly unknown[],
        event: GameEvent,
        begin: () => IBlockDraft,
        place: BlockPlace = BlockPlace.AfterMoves
    ): IGroup & { draft: IBlockDraft & { targets: BlockRef[] } } {
        let found = groups.find((group) => group.kind === kind && group.context === context && group.key.length === key.length && group.key.every((part, i) => part === key[i]));
        if (found === undefined) {
            const draft = begin();
            draft.targets ??= [];
            if (draft.src === undefined) {
                delete draft.src;
            }
            found = { kind, context, key, draft, place, events: [] };
            groups.push(found);
        }
        if (!found.events.includes(event)) {
            found.events.push(event);
        }
        return found as IGroup & { draft: IBlockDraft & { targets: BlockRef[] } };
    }

    private queueGroups(groups: readonly IGroup[]): void {
        if (groups.length === 0) {
            return;
        }
        // occurrences of one kind at the same time share a group
        const shared = new Map<string, number>();
        for (const group of groups) {
            if (groupedKinds.has(group.kind) && groups.some((other) => other !== group && other.kind === group.kind)) {
                let id = shared.get(group.kind);
                if (id === undefined) {
                    id = this.state.takeGroup();
                    shared.set(group.kind, id);
                }
                group.draft.group = id;
            }
        }
        for (const group of groups) {
            const draft = group.draft;
            if (draft.targets !== undefined && draft.targets.length === 0) {
                delete draft.targets;
            }
            draft.parent = group.parentGroup?.block ?? group.parent ?? this.enclosing(group.context) ?? group.fallbackParent ?? null;
            const context = group.context;
            // a cost paid for a card before it is played waits for the play block, its parent
            const waitsForPlay = context !== null && draft.parent === null && context.ability?.isPlayCardAbility() === true;
            if (waitsForPlay) {
                // through every decision of the payment (credits, a cost adjuster's choice), until the play is written or
                // abandoned; a card it names that leaves the board still ends the wait (W-24, W-25)
                draft.waitFor = () => (draft.parent !== null && draft.parent !== undefined) || !this.isResolving(context);
                draft.waitLimit = Number.POSITIVE_INFINITY;
            } else if (draft.parent !== null && draft.parent.draft.waitFor !== undefined && draft.waitFor === undefined && this.queue.isWaiting(draft.parent)) {
                // under a block that waits: written when that block is, after it
                draft.waitFor = draft.parent.draft.waitFor;
            } else if (draft.parent === null && group.sibling !== undefined) {
                // beside the damage that caused it, and written when that damage is
                draft.siblingOf = group.sibling;
                draft.waitFor = group.sibling.draft.waitFor;
            }
            const block = this.queue.add(draft, group.place);
            group.block = block;
            if (waitsForPlay) {
                const held = this.heldCosts.get(context) ?? [];
                held.push(block);
                this.heldCosts.set(context, held);
            } else if (draft.waitFor === undefined) {
                this.flushWanted = true;
            }
            for (const event of group.events) {
                this.eventBlocks.set(event, block);
            }
            if (group.kind === 'damage') {
                cardsIn(draft.targets).forEach((card) => this.lastDamage.set(card, block));
            }
        }
    }

    /** Queues a block the next settled event window flushes. */
    private put(draft: IBlockDraft, place: BlockPlace, before: QueuedBlock | null = null): QueuedBlock {
        this.flushWanted = true;
        return this.queue.add(draft, place, before);
    }

    private seat(player: unknown): Seat | undefined {
        return isPlayer(player) ? seatIn(this.game, player) ?? undefined : undefined;
    }

    /** The card whose ability a context resolves; none for the game's own steps. */
    private sourceOf(context: AbilityContext | null | undefined): Card | undefined {
        const source: unknown = context?.source;
        return isCard(source) ? source : undefined;
    }
}
