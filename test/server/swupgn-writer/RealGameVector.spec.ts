import * as fs from 'fs';
import * as path from 'path';
import { boardAt, parse } from '@swupgn/format';
import { Randomness } from '../../../server/game/core/Randomness';
import { Helpers } from '../../../server/game/core/utils/Helpers';

/**
 * The game behind the `real-game` conformance vector (swupgn/vectors): a whole game from setup to a defeated base,
 * played by the engine with blocks on. Each deck is listed in the order its cards are drawn; `stacked` turns that into
 * the list the harness takes, so that the seeded opening shuffle deals it in that order.
 */
describe('SWU-PGN real game vector', function() {
    const seed = 'swu-pgn-real-game-vector';

    const p1Draws = [
        // opening hand
        'leia-organa#defiant-princess', 'lothal-insurgent', 'daring-raid', 'smugglers-aid', 'battlefield-marine', 'alliance-xwing',
        // regroup 1, 2, 3, ...
        'guerilla-soldier', 'battlefield-marine',
        'leia-organa#defiant-princess', 'battlefield-marine',
        'sneak-attack', 'wampa',
        'k2so#cassians-counterpart', 'waylay',
        'dont-get-cocky', 'battlefield-marine',
        'open-fire', 'battlefield-marine',
        'battlefield-marine', 'battlefield-marine', 'battlefield-marine', 'battlefield-marine', 'battlefield-marine', 'battlefield-marine'
    ];

    const p2Draws = [
        'tieln-fighter', 'snowtrooper-lieutenant', 'patrolling-vwing', 'tactical-advantage', 'atst', 'steadfast-battalion',
        'take-captive', 'atst',
        'superlaser-technician', 'emperors-royal-guard',
        'seventh-fleet-defender', 'atst',
        'repair', 'regional-governor',
        'atst', 'atst',
        'atst', 'atst',
        'atst', 'atst', 'atst', 'atst', 'atst', 'atst'
    ];

    /**
     * The deck lists that the opening shuffle, seeded with `seed`, turns into `p1` and `p2`, top card first. The setup
     * phase shuffles P1's deck and then P2's, drawing nothing from the generator before or between: the same shuffle of
     * index lists of the same lengths gives each card's place.
     */
    function stacked(p1: string[], p2: string[]): [string[], string[]] {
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

    integration(function(contextRef) {
        it('plays from setup to a defeated base', async function () {
            const [deck1, deck2] = stacked(p1Draws, p2Draws);
            // the flip for who chooses the initiative is made while the game is set up, before it can be seeded: P1 wins it
            const flip = spyOn(Helpers, 'randomItem').and.callFake(<T>(items: readonly T[]) => items[0]);
            await contextRef.setupTestAsync({
                phase: 'setup',
                player1: { leader: 'sabine-wren#galvanized-revolutionary', base: 'chopper-base', deck: deck1 },
                player2: { leader: 'emperor-palpatine#galactic-ruler', base: 'echo-base', deck: deck2 }
            });
            const { context } = contextRef;
            const game = context.game;
            game.swuPgnWriter.enableBlocks();
            game.setRandomSeed(seed);
            flip.and.callThrough();

            const p1 = context.player1;
            const p2 = context.player2;
            const inHand = (p: typeof p1, name: string) => p.findCardsByName(name, 'hand')[0];
            const inPlay = (p: typeof p1, name: string) => p.findCardsByName(name, ['groundArena', 'spaceArena'])[0];
            const promptOf = (p: typeof p1) => {
                const prompt = p.currentPrompt();
                return `${prompt.menuTitle ?? ''} | ${prompt.promptTitle ?? ''} | [${p.currentButtons.join(', ')}] | cards: ${(p.currentActionTargets ?? []).map((c) => c.internalName).join(', ')}`;
            };
            let stepNo = 0;

            /** Runs one move; on failure says which, and what each seat was asked. */
            const step = (move: () => void) => {
                stepNo++;
                try {
                    move();
                } catch (error) {
                    throw new Error(`step ${stepNo} (${move.toString().replace(/^\(\) => /, '')}) failed: ${(error as Error).message}\n  P1: ${promptOf(p1)}\n  P2: ${promptOf(p2)}`);
                }
            };
            const passIfAsked = (p: typeof p1) => {
                if (p.hasPrompt('Choose an action') || p.currentButtons.includes('Pass')) {
                    p.passAction();
                }
            };
            const resource = (p: typeof p1, ...names: string[]) => {
                for (const name of names) {
                    p.clickCard(inHand(p, name));
                }
                p.clickDone();
            };

            const status = (label: string) => console.log(`\n${label}\n P1: ${promptOf(p1)}\n P2: ${promptOf(p2)}\n hand1 ${p1.hand.map((c) => c.internalName)} | hand2 ${p2.hand.map((c) => c.internalName)}\n play1 ${p1.findCardsByName(p1Draws.concat(['sabine-wren#galvanized-revolutionary']), ['groundArena', 'spaceArena']).map((c) => c.internalName + (c.exhausted ? '*' : '') + '/' + c.damage)} | play2 ${p2.findCardsByName(p2Draws.concat(['emperor-palpatine#galactic-ruler']), ['groundArena', 'spaceArena']).map((c) => c.internalName + (c.exhausted ? '*' : '') + '/' + c.damage)}\n res1 ${p1.readyResourceCount}/${p1.resources.length} res2 ${p2.readyResourceCount}/${p2.resources.length} base1 ${context.p1Base.damage} base2 ${context.p2Base.damage} initiative ${game.initiativePlayer?.name}`);

            // setup: P1 wins the flip and starts with the initiative; both keep; each resources two cards
            context.selectInitiativePlayer(p1);
            expect(p1.hand.map((card) => card.internalName).sort()).toEqual(p1Draws.slice(0, 6).sort());
            expect(p2.hand.map((card) => card.internalName).sort()).toEqual(p2Draws.slice(0, 6).sort());
            p1.clickPrompt('Keep');
            p2.clickPrompt('Keep');
            resource(p1, 'smugglers-aid', 'battlefield-marine');
            resource(p2, 'atst', 'steadfast-battalion');

            // round 1
            step(() => p1.clickCard(inHand(p1, 'daring-raid')));
            step(() => p1.clickCard(context.p2Base));
            step(() => p2.clickCard(inHand(p2, 'tieln-fighter')));
            step(() => p1.passAction());
            step(() => p2.clickCard(inHand(p2, 'tactical-advantage')));
            step(() => p2.clickCard(inPlay(p2, 'tieln-fighter')));
            step(() => p1.passAction());
            step(() => p2.claimInitiative());
            step(() => passIfAsked(p1));
            step(() => resource(p1, 'battlefield-marine'));
            step(() => resource(p2, 'atst'));

            // round 2: P2 has the initiative
            step(() => p2.clickCard(inHand(p2, 'snowtrooper-lieutenant')));
            step(() => p2.clickCard(inPlay(p2, 'tieln-fighter')));
            step(() => p2.clickCard(context.p1Base));
            step(() => p1.clickCard(inHand(p1, 'leia-organa#defiant-princess')));
            step(() => p1.clickPrompt('Ready a friendly resource'));
            step(() => p2.passAction());
            step(() => p1.clickCard(inHand(p1, 'lothal-insurgent')));
            step(() => p2.passAction());
            step(() => p1.passAction());
            step(() => resource(p1, 'battlefield-marine'));
            step(() => resource(p2, 'emperors-royal-guard'));

            // round 3
            step(() => p2.clickCard(inHand(p2, 'take-captive')));
            step(() => p2.clickCard(inPlay(p2, 'snowtrooper-lieutenant')));
            step(() => p2.clickCard(inPlay(p1, 'leia-organa#defiant-princess')));
            step(() => p1.clickCard(context.p1Leader));
            step(() => p1.clickPrompt('Deploy Sabine Wren'));
            step(() => p2.clickCard(context.p2Leader));
            step(() => p2.clickCard(inPlay(p2, 'tieln-fighter')));
            step(() => p2.clickCard(inPlay(p1, 'lothal-insurgent')));
            step(() => p1.clickCard(inHand(p1, 'guerilla-soldier')));
            step(() => p1.clickPrompt('Deal indirect damage to opponent'));
            step(() => p2.setDistributeIndirectDamagePromptState(new Map([[context.p2Base, 3]])));
            step(() => p2.passAction());
            step(() => p1.clickCard(inPlay(p1, 'lothal-insurgent')));
            step(() => p1.clickCard(inPlay(p2, 'snowtrooper-lieutenant')));
            step(() => p2.passAction());
            step(() => p1.clickCard(context.p1Leader));
            step(() => p1.clickCard(context.p2Base));
            step(() => p2.passAction());
            step(() => p1.clickCard(inPlay(p1, 'guerilla-soldier')));
            step(() => p1.clickCard(context.p2Base));
            step(() => p2.passAction());
            step(() => p1.passAction());
            step(() => resource(p1, 'alliance-xwing'));
            step(() => resource(p2, 'atst'));

            // round 4
            step(() => p2.clickCard(inHand(p2, 'superlaser-technician')));
            step(() => p1.clickCard(inHand(p1, 'sneak-attack')));
            step(() => p1.clickCard(inHand(p1, 'wampa')));
            step(() => p2.passAction());
            step(() => p1.clickCard(inPlay(p1, 'wampa')));
            step(() => p1.clickCard(inPlay(p2, 'superlaser-technician')));
            step(() => p2.clickPrompt('Trigger'));
            step(() => p2.passAction());
            step(() => p1.clickCard(inHand(p1, 'leia-organa#defiant-princess')));
            step(() => p1.clickCard(p1.findCardsByName('leia-organa#defiant-princess', 'groundArena').find((c) => c.exhausted === false && c.damage === 0) ?? p1.currentActionTargets[0]));
            step(() => p1.clickPrompt('Exhaust a unit'));
            step(() => p1.clickCard(inPlay(p1, 'guerilla-soldier')));
            step(() => p2.clickCard(inHand(p2, 'repair')));
            step(() => p2.clickCard(context.p2Base));
            step(() => p1.clickCard(context.p1Leader));
            step(() => p1.clickCard(context.p2Base));
            step(() => p2.passAction());
            step(() => passIfAsked(p1));
            step(() => p1.clickPrompt('Skip Resourcing'));
            step(() => resource(p2, 'atst'));

            // round 5
            step(() => p2.clickCard(inHand(p2, 'regional-governor')));
            step(() => p2.chooseListOption('Open Fire'));
            step(() => p1.clickCard(inHand(p1, 'k2so#cassians-counterpart')));
            step(() => p2.passAction());
            step(() => p1.clickCard(inPlay(p1, 'guerilla-soldier')));
            step(() => p1.clickCard(inPlay(p2, 'regional-governor')));
            step(() => p2.passAction());
            step(() => p1.clickCard(context.p1Leader));
            step(() => p1.clickCard(context.p2Base));
            step(() => p2.passAction());
            step(() => p1.clickCard(inPlay(p1, 'leia-organa#defiant-princess')));
            step(() => p1.clickCard(context.p2Base));
            step(() => p2.passAction());
            step(() => passIfAsked(p1));
            step(() => resource(p1, 'battlefield-marine'));
            step(() => resource(p2, 'atst'));

            // round 6
            step(() => p2.clickCard(inHand(p2, 'atst')));
            step(() => p1.clickCard(inHand(p1, 'waylay')));
            step(() => p1.clickCard(inPlay(p2, 'atst')));
            step(() => p2.passAction());
            step(() => p1.clickCard(inPlay(p1, 'k2so#cassians-counterpart')));
            step(() => p1.clickCard(inPlay(p2, 'regional-governor')));
            step(() => p2.passAction());
            step(() => p1.clickCard(context.p1Leader));
            step(() => p1.clickCard(context.p2Base));
            step(() => p2.passAction());
            step(() => p1.clickCard(inPlay(p1, 'leia-organa#defiant-princess')));
            step(() => p1.clickCard(context.p2Base));
            step(() => p2.passAction());
            step(() => p1.clickCard(inPlay(p1, 'guerilla-soldier')));
            step(() => p1.clickCard(context.p2Base));
            step(() => p2.passAction());
            step(() => passIfAsked(p1));
            step(() => resource(p1, 'battlefield-marine'));
            step(() => resource(p2, 'atst'));

            // round 7
            step(() => p2.clickCard(inHand(p2, 'atst')));
            step(() => p1.clickCard(inHand(p1, 'dont-get-cocky')));
            step(() => p1.clickCard(inPlay(p2, 'atst')));
            step(() => p1.clickDone());
            step(() => p1.clickPrompt('Reveal another card'));
            step(() => p1.clickDone());
            step(() => p1.clickPrompt('Reveal another card'));
            step(() => p1.clickDone());
            step(() => p1.clickPrompt('Stop revealing cards'));
            step(() => p2.clickCard(context.p2Leader));
            step(() => p2.clickPrompt('Deal 1 damage to a unit and draw a card'));
            step(() => p2.clickCard(inPlay(p2, 'atst')));
            step(() => p2.clickCard(inPlay(p1, 'k2so#cassians-counterpart')));
            step(() => p1.clickCard(context.p1Leader));
            step(() => p1.clickCard(context.p2Base));
            context.ignoreUnresolvedActionPhasePrompts = true;
            expect(game.winnerNames).toEqual(['player1']);

            const writer = game.swuPgnWriter;
            expect(writer.errors).toBe(0);
            const out = process.env.SWUPGN_VECTOR_OUT;
            if (out) {
                const profiles: [string, 'full' | 1 | 2 | 'public'][] = [['full', 'full'], ['p1', 1], ['p2', 2], ['public', 'public']];
                for (const [profile, view] of profiles) {
                    // the vector is regenerated by hand: pin the tags that differ on every run (the same in every view, so
                    // each redacted file is still what redacting the full one gives)
                    const text = writer.fileFor(view)
                        .replace(/^\[GameId ".*"\]$/m, '[GameId "vector-real-game"]')
                        .replace(/^\[Date ".*"\]$/m, '[Date "2026-12-02T12:00:00.000Z"]')
                        .replace(/^\[EndDate ".*"\]$/m, '[EndDate "2026-12-02T12:40:00.000Z"]');
                    fs.writeFileSync(path.join(out, `real-game.${profile}.swupgn`), text);
                    const file = parse(text);
                    const steps = file.records.filter((record) => record.t === 'step').length;
                    const boards = Array.from({ length: steps }, (_, k) => JSON.stringify(boardAt(file, k)) + '\n');
                    fs.writeFileSync(path.join(out, `real-game.${profile}.boards.jsonl`), boards.join(''));
                }
            }
        });
    });
});
