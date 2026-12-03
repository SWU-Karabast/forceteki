import * as fs from 'fs';
import * as path from 'path';
import { boardAt, parse } from '@swupgn/format';
import type { SwuPgnFileView } from '../../../server/game/core/swupgn/SwuPgnWriter';
import { Randomness } from '../../../server/game/core/Randomness';
import { Helpers } from '../../../server/game/core/utils/Helpers';
import type { PlayerInteractionWrapper } from '../../helpers/PlayerInteractionWrapper';

/**
 * The games behind the real-game conformance vectors (swupgn/vectors): whole games from setup to a defeated base,
 * played by the engine with blocks on, move by move. Each deck is listed in the order its cards are drawn, and
 * `stacked` turns that into the list the harness takes, so that the seeded opening shuffle deals it in that order.
 * `RealGameVector.spec.ts` plays them; with `SWUPGN_VECTOR_OUT=<dir>` it writes each vector's files there.
 */

type Seat = PlayerInteractionWrapper;

interface IVectorSide {
    leader: string;
    base: string;

    /** The deck, top card first: the opening hand, then the cards drawn in order. */
    draws: string[];
}

export interface IVectorGame {
    name: string;
    seed: string;
    p1: IVectorSide;
    p2: IVectorSide;

    /** The seat whose base the game ends by destroying. */
    winner: 'player1' | 'player2';

    /** The moves after the opening hands are dealt, starting with P1's choice of who takes the initiative. */
    play: (table: VectorTable) => void;
}

/** What a game's moves are written with: the seats, the cards, and a wrapper that says which move failed. */
export class VectorTable {
    public readonly p1: Seat;
    public readonly p2: Seat;
    private moves = 0;

    public constructor(public readonly context: SwuTestContext) {
        this.p1 = context.player1;
        this.p2 = context.player2;
    }

    public inHand(seat: Seat, name: string) {
        return seat.findCardsByName(name, 'hand')[0];
    }

    public inPlay(seat: Seat, name: string) {
        return seat.findCardsByName(name, ['groundArena', 'spaceArena'])[0];
    }

    /** Runs one move; on failure says which, and what each seat was asked. */
    public step(move: () => void): void {
        this.moves++;
        try {
            move();
        } catch (error) {
            const what = move.toString().replace(/^\(\) => /, '');
            throw new Error(`move ${this.moves} (${what}) failed: ${(error as Error).message}\n  P1: ${this.promptOf(this.p1)}\n  P2: ${this.promptOf(this.p2)}`);
        }
    }

    /** Puts the named cards from the seat's hand into its resource row, then closes the prompt. */
    public resource(seat: Seat, ...names: string[]): void {
        for (const name of names) {
            seat.clickCard(this.inHand(seat, name));
        }
        seat.clickDone();
    }

    /** Passes when the seat is the one asked to act. */
    public passIfAsked(seat: Seat): void {
        if (seat.hasPrompt('Choose an action') || seat.currentButtons.includes('Pass')) {
            seat.passAction();
        }
    }

    /** Prints both seats' prompts, hands, units and resources: for writing a game, not for a finished one. */
    public status(label: string): void {
        const { context } = this;
        const units = (seat: Seat) => [...context.game.groundArena.cards, ...context.game.spaceArena.cards]
            .filter((card) => card.controller === seat.player && card.isUnit())
            .map((card) => `${card.internalName}${card.exhausted ? '*' : ''}/${card.damage}${card.upgrades.length > 0 ? '+' + card.upgrades.map((upgrade) => upgrade.internalName).join('+') : ''}`);
        const line = (seat: Seat, base: { damage: number }) => `hand ${seat.hand.map((card) => card.internalName).join(',')}\n   play ${units(seat).join(', ')}\n   resources ${seat.readyResourceCount}/${seat.resources.length} base ${base.damage}`;
        // eslint-disable-next-line no-console
        console.log(`\n${label} (round ${context.game.roundNumber}, initiative ${context.game.initiativePlayer?.name})\n P1: ${this.promptOf(this.p1)}\n   ${line(this.p1, context.p1Base)}\n P2: ${this.promptOf(this.p2)}\n   ${line(this.p2, context.p2Base)}`);
    }

    /** What the seat is asked now, for a failure message or while writing a game. */
    public promptOf(seat: Seat): string {
        const prompt = seat.currentPrompt();
        const cards = (seat.currentActionTargets ?? []).map((card) => card.internalName).join(', ');
        return `${prompt.menuTitle ?? ''} | ${prompt.promptTitle ?? ''} | [${seat.currentButtons.join(', ')}] | cards: ${cards}`;
    }
}

/**
 * The deck lists that the opening shuffle, seeded with `seed`, turns into `p1` and `p2`, top card first. The setup
 * phase shuffles P1's deck and then P2's, drawing nothing from the generator before or between: the same shuffle of
 * index lists of the same lengths gives each card's place.
 */
function stacked(seed: string, p1: string[], p2: string[]): [string[], string[]] {
    const rng = new Randomness();
    rng.reseed(seed);
    return [p1, p2].map((draws) => {
        const order = Helpers.shuffle(draws.map((_, i) => i), rng);
        const list: string[] = [];
        order.forEach((from, i) => {
            list[from] = draws[i];
        });
        return list;
    }) as [string[], string[]];
}

const views: [string, SwuPgnFileView][] = [['full', 'full'], ['p1', 1], ['p2', 2], ['public', 'public']];

/**
 * Plays `vector` to its end, checks its winner won with no writer error, and writes its files when `SWUPGN_VECTOR_OUT` is
 * set. `onStart` is called with the game once it is set up and seeded, before the first decision.
 */
export async function playVectorGame(
    contextRef: { context: SwuTestContext; setupTestAsync: (options: unknown) => Promise<void> },
    vector: IVectorGame,
    onStart?: (game: SwuTestContext['game']) => void
): Promise<void> {
    const [deck1, deck2] = stacked(vector.seed, vector.p1.draws, vector.p2.draws);
    // the flip for who chooses the initiative is made while the game is set up, before it can be seeded: P1 wins it
    const flip = spyOn(Helpers, 'randomItem').and.callFake(<T>(items: readonly T[]) => items[0]);
    await contextRef.setupTestAsync({
        phase: 'setup',
        player1: { leader: vector.p1.leader, base: vector.p1.base, deck: deck1 },
        player2: { leader: vector.p2.leader, base: vector.p2.base, deck: deck2 }
    });
    const { context } = contextRef;
    const game = context.game;
    // a vector records blocks; the writer benchmark plays it in the mode it measures (`SWUPGN_WRITER`, `off` for none)
    if (!process.env.SWUPGN_BENCHMARK) {
        game.swuPgnWriter.enableBlocks();
    }
    game.setRandomSeed(vector.seed);
    flip.and.callThrough();
    onStart?.(game);

    const table = new VectorTable(context);
    vector.play(table);

    context.ignoreUnresolvedActionPhasePrompts = true;
    expect(game.winnerNames).toEqual([vector.winner]);
    const writer = game.swuPgnWriter;
    if (writer === null) {
        expect(process.env.SWUPGN_BENCHMARK).withContext('only the benchmark runs with no writer (SWUPGN_WRITER=off)')
            .toBeDefined();
        return;
    }
    expect(writer.errors).toBe(0);

    const out = process.env.SWUPGN_VECTOR_OUT;
    if (out) {
        for (const [profile, view] of views) {
            // the vector is regenerated by hand: pin the tags that differ on every run (the same in every view, so
            // each redacted file is still what redacting the full one gives)
            const text = writer.fileFor(view)
                .replace(/^\[GameId ".*"\]$/m, `[GameId "vector-${vector.name}"]`)
                .replace(/^\[Date ".*"\]$/m, '[Date "2026-12-02T12:00:00.000Z"]')
                .replace(/^\[EndDate ".*"\]$/m, '[EndDate "2026-12-02T12:40:00.000Z"]');
            fs.writeFileSync(path.join(out, `${vector.name}.${profile}.swupgn`), text);
            const file = parse(text);
            const steps = file.records.filter((record) => record.t === 'step').length;
            const boards = Array.from({ length: steps }, (_, k) => JSON.stringify(boardAt(file, k)) + '\n');
            fs.writeFileSync(path.join(out, `${vector.name}.${profile}.boards.jsonl`), boards.join(''));
        }
    }
}
