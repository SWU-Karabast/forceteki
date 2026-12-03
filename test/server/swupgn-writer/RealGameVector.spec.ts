import type { IVectorGame, VectorTable } from './vectorGames';
import type { IDecisionTime } from './scriptedGameDecisions';
import { timeDecisions } from './scriptedGameDecisions';
import { playVectorGame } from './vectorGames';

const realGameP1 = [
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

const realGameP2 = [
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
 * real-game: Sabine Wren on Chopper Base against Emperor Palpatine on Echo Base. A capture and a rescue, a deploy, a
 * unique-rule defeat, excess and indirect damage, a random discard, a named card, a return, deck reveals, lasting and
 * delayed effects, the initiative claimed, and Sabine's attack destroying P2's base in round 7.
 */
const realGame: IVectorGame = {
    name: 'real-game',
    seed: 'swu-pgn-real-game-vector',
    winner: 'player1',
    p1: { leader: 'sabine-wren#galvanized-revolutionary', base: 'chopper-base', draws: realGameP1 },
    p2: { leader: 'emperor-palpatine#galactic-ruler', base: 'echo-base', draws: realGameP2 },
    play: (table: VectorTable) => {
        const { context, p1, p2 } = table;
        const step = (move: () => void) => table.step(move);
        const inHand = (seat: typeof p1, name: string) => table.inHand(seat, name);
        const inPlay = (seat: typeof p1, name: string) => table.inPlay(seat, name);
        const resource = (seat: typeof p1, ...names: string[]) => table.resource(seat, ...names);
        const passIfAsked = (seat: typeof p1) => table.passIfAsked(seat);

        // setup: P1 wins the flip and starts with the initiative; both keep; each resources two cards
        context.selectInitiativePlayer(p1);
        expect(p1.hand.map((card) => card.internalName).sort()).toEqual(realGameP1.slice(0, 6).sort());
        expect(p2.hand.map((card) => card.internalName).sort()).toEqual(realGameP2.slice(0, 6).sort());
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
    }
};

const controlGameP1 = [
    'seasoned-shoretrooper', 'snowtrooper-lieutenant', 'general-tagge#concerned-commander', 'traitorous', 'cell-block-guard', 'tieln-fighter',
    'tactical-advantage', 'atst',
    'search-your-feelings', 'seasoned-shoretrooper',
    'cell-block-guard', 'atst',
    'atst', 'atst',
    'atst', 'atst',
    'atst', 'atst', 'atst', 'atst', 'atst', 'atst', 'atst', 'atst'
];

const controlGameP2 = [
    'rebel-pathfinder', 'battlefield-marine', 'bodhi-rook#imperial-defector', 'moment-of-peace', 'smugglers-aid', 'alliance-xwing',
    'change-of-heart', 'k2so#cassians-counterpart',
    'wilderness-fighter', 'battlefield-marine',
    'fleet-lieutenant', 'battlefield-marine',
    'battlefield-marine', 'battlefield-marine',
    'battlefield-marine', 'battlefield-marine',
    'battlefield-marine', 'battlefield-marine', 'battlefield-marine', 'battlefield-marine', 'battlefield-marine', 'battlefield-marine'
];

/**
 * real-game-control: Grand Moff Tarkin on Energy Conversion Lab against Han Solo on Jedha City. Experience and
 * Shield tokens, a unit taken with Traitorous and another with Change of Heart and given back at the regroup, a
 * search, a look at a hand and a discard from it, a card played with Smuggle, and a When Defeated choice.
 */
const controlGame: IVectorGame = {
    name: 'real-game-control',
    seed: 'swu-pgn-real-game-control',
    winner: 'player1',
    p1: { leader: 'grand-moff-tarkin#oversector-governor', base: 'energy-conversion-lab', draws: controlGameP1 },
    p2: { leader: 'han-solo#audacious-smuggler', base: 'jedha-city', draws: controlGameP2 },
    play: (table: VectorTable) => {
        const { context, p1, p2 } = table;
        const step = (move: () => void) => table.step(move);
        const inHand = (seat: typeof p1, name: string) => table.inHand(seat, name);
        const inPlay = (seat: typeof p1, name: string) => table.inPlay(seat, name);
        const resource = (seat: typeof p1, ...names: string[]) => table.resource(seat, ...names);

        context.selectInitiativePlayer(p1);
        expect(p1.hand.map((card) => card.internalName).sort()).toEqual(controlGameP1.slice(0, 6).sort());
        expect(p2.hand.map((card) => card.internalName).sort()).toEqual(controlGameP2.slice(0, 6).sort());
        p1.clickPrompt('Keep');
        p2.clickPrompt('Keep');
        resource(p1, 'cell-block-guard', 'tieln-fighter');
        resource(p2, 'smugglers-aid', 'alliance-xwing');

        // round 1
        step(() => p1.clickCard(inHand(p1, 'seasoned-shoretrooper')));
        step(() => p2.clickCard(inHand(p2, 'rebel-pathfinder')));
        step(() => p1.passAction());
        step(() => p2.passAction());
        step(() => resource(p1, 'atst'));
        step(() => resource(p2, 'battlefield-marine'));

        // round 2
        step(() => p1.clickCard(inHand(p1, 'general-tagge#concerned-commander')));
        step(() => p1.clickCard(inPlay(p1, 'seasoned-shoretrooper')));
        step(() => p1.clickDone());
        step(() => p2.clickCard(inHand(p2, 'bodhi-rook#imperial-defector')));
        step(() => p2.clickCardInDisplayCardPrompt(inHand(p1, 'tactical-advantage')));
        step(() => p1.clickCard(inPlay(p1, 'seasoned-shoretrooper')));
        step(() => p1.clickCard(context.p2Base));
        step(() => p2.clickCard(inPlay(p2, 'rebel-pathfinder')));
        step(() => p2.clickCard(context.p1Base));
        step(() => p1.passAction());
        step(() => p2.passAction());
        step(() => resource(p1, 'seasoned-shoretrooper'));
        step(() => resource(p2, 'battlefield-marine'));

        // round 3
        step(() => p1.clickCard(context.p1Leader));
        step(() => p1.clickCard(inPlay(p1, 'general-tagge#concerned-commander')));
        step(() => p2.clickCard(inHand(p2, 'moment-of-peace')));
        step(() => p2.clickCard(inPlay(p2, 'bodhi-rook#imperial-defector')));
        step(() => p1.clickCard(inHand(p1, 'snowtrooper-lieutenant')));
        step(() => p1.clickCard(inPlay(p1, 'seasoned-shoretrooper')));
        step(() => p1.clickCard(inPlay(p2, 'bodhi-rook#imperial-defector')));
        step(() => p2.clickCard(inPlay(p2, 'rebel-pathfinder')));
        step(() => p2.clickCard(context.p1Base));
        step(() => p1.clickCard(inPlay(p1, 'general-tagge#concerned-commander')));
        step(() => p1.clickCard(context.p2Base));
        step(() => p2.passAction());
        step(() => p1.passAction());
        step(() => resource(p1, 'cell-block-guard'));
        step(() => resource(p2, 'battlefield-marine'));

        // round 4
        step(() => p1.clickCard(inHand(p1, 'traitorous')));
        step(() => p1.clickCard(inPlay(p2, 'rebel-pathfinder')));
        step(() => p2.clickCard(context.p2Leader));
        step(() => p2.clickCard(inHand(p2, 'wilderness-fighter')));
        // the Pathfinder is P2's card, under P1's control
        step(() => p1.clickCard(inPlay(p2, 'rebel-pathfinder')));
        step(() => p1.clickCard(context.p2Base));
        step(() => p2.clickCard(p2.findCardsByName('smugglers-aid', 'resource')[0]));
        step(() => p1.clickCard(inPlay(p1, 'general-tagge#concerned-commander')));
        step(() => p1.clickCard(inPlay(p2, 'bodhi-rook#imperial-defector')));
        step(() => p2.clickCard(inHand(p2, 'fleet-lieutenant')));
        step(() => p1.clickCard(inPlay(p1, 'seasoned-shoretrooper')));
        step(() => p1.clickCard(context.p2Base));
        step(() => p2.passAction());
        step(() => p1.clickCard(inPlay(p1, 'snowtrooper-lieutenant')));
        step(() => p1.clickCard(context.p2Base));
        step(() => p2.passAction());
        step(() => p1.passAction());
        step(() => resource(p1, 'atst'));
        step(() => resource(p2, 'battlefield-marine'));

        // round 5: Han Solo's delayed effect defeats one of P2's resources as the action phase starts
        step(() => p2.clickCard(p2.findCardsByName('wilderness-fighter', 'resource')[0]));
        step(() => p1.clickCard(inHand(p1, 'search-your-feelings')));
        step(() => p1.clickCardInDisplayCardPrompt(p1.findCardsByName('atst', 'deck')[0]));
        step(() => p2.clickCard(inHand(p2, 'change-of-heart')));
        step(() => p2.clickCard(inPlay(p1, 'seasoned-shoretrooper')));
        step(() => p1.clickCard(inPlay(p2, 'rebel-pathfinder')));
        step(() => p1.clickCard(context.p2Base));
        step(() => p2.clickCard(inPlay(p1, 'seasoned-shoretrooper')));
        step(() => p2.clickCard(context.p1Base));
        step(() => p1.clickCard(inPlay(p1, 'snowtrooper-lieutenant')));
        step(() => p1.clickCard(context.p2Base));
        step(() => p2.clickCard(inPlay(p2, 'fleet-lieutenant')));
        step(() => p2.clickCard(context.p1Base));
        step(() => p1.passAction());
        step(() => p2.passAction());
        step(() => resource(p1, 'atst'));
        step(() => resource(p2, 'battlefield-marine'));

        // round 6
        step(() => p1.clickCard(inHand(p1, 'atst')));
        step(() => p2.clickCard(inHand(p2, 'k2so#cassians-counterpart')));
        step(() => p1.clickCard(inPlay(p1, 'seasoned-shoretrooper')));
        step(() => p1.clickCard(inPlay(p2, 'k2so#cassians-counterpart')));
        step(() => p2.clickPrompt('The opponent discards a card'));
        step(() => p1.clickCard(inHand(p1, 'atst')));
        step(() => p2.passAction());
        step(() => p1.clickCard(inPlay(p2, 'rebel-pathfinder')));
        step(() => p1.clickCard(context.p2Base));
        step(() => p2.clickCard(inPlay(p2, 'fleet-lieutenant')));
        step(() => p2.clickCard(context.p1Base));
        step(() => p1.clickCard(inPlay(p1, 'snowtrooper-lieutenant')));
        step(() => p1.clickCard(context.p2Base));
        step(() => p2.passAction());
        step(() => p1.passAction());
        step(() => resource(p1, 'atst'));
        step(() => resource(p2, 'battlefield-marine'));

        // round 7
        step(() => p1.clickCard(inPlay(p1, 'atst')));
        step(() => p1.clickCard(context.p2Base));
        step(() => p2.clickCard(context.p2Base));
        step(() => p2.clickCard(inPlay(p2, 'rebel-pathfinder')));
        step(() => p1.clickCard(inPlay(p1, 'snowtrooper-lieutenant')));
        step(() => p1.clickCard(context.p2Base));
    }
};

/**
 * With `SWUPGN_BENCHMARK=late`, the writer benchmark's late-game workload (`scripts/swupgn-benchmark.js`, `Llate`): each
 * game is played `SWUPGN_PASSES` times (default 6), the first untimed, and the time of its decisions is printed as
 * `SWUPGN_LOBBY_MS`.
 */
describe('SWU-PGN real game vectors', function() {
    integration(function(contextRef) {
        const benchmark = process.env.SWUPGN_BENCHMARK === 'late';
        const passes = benchmark ? Number(process.env.SWUPGN_PASSES ?? 6) : 1;
        const time: IDecisionTime = { decisions: 0, ms: 0 };
        if (benchmark) {
            afterAll(function () {
                console.log(`\nSWUPGN_LOBBY_MS ${JSON.stringify(time)}`);
            });
        }

        for (let pass = 1; pass <= passes; pass++) {
            for (const vector of [realGame, controlGame]) {
                const timed = benchmark && pass > 1;
                it(`${vector.name} plays from setup to a defeated base${passes > 1 ? `, pass ${pass}${timed ? '' : ' (warm-up)'}` : ''}`, async function () {
                    await playVectorGame(contextRef, vector, timed ? (game) => timeDecisions(game, time) : undefined);
                });
            }
        }
    });
});
