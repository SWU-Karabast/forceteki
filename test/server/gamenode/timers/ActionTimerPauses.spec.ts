import { PlayerTimeRemainingStatus } from '../../../../server/game/core/actionTimer/IActionTimer';
import { PlayerOptionSetting } from '../../../../server/game/core/Constants';
import { UndoMode } from '../../../../server/game/core/snapshot/SnapshotManager';
import { actionTimerLimits } from '../../../helpers/server/ActionTimerLimits';
import { serverIntegration } from '../../../helpers/server/ServerIntegrationHelper';

const { turnTimeMs } = actionTimerLimits;

/**
 * What can hold a player's action timer, and what cannot: an undo request pauses the requester's time while the
 * opponent decides, the undo a player is offered when they can no longer pay a cost gives them no time back, and nothing
 * else a player sends affects it. The game-timer area's rows T9, T10 and T12.
 */
describe('Action timer pauses', function () {
    serverIntegration(function (contextRef) {
        describe('an undo request', function () {
            it('pauses the requester\'s timer while the opponent decides, and resumes it where it was if they deny it', async function () {
                const { harness } = contextRef;
                const { owner, guest } = await harness.startLiveGameAsync();
                const { active, waiting } = await harness.playThroughSetupAsync(owner, guest);
                await harness.clock.advanceAsync(2_000);

                await active.quickUndoAsync();

                expect(waiting.prompt.buttons.map((button) => button.text)).withContext('the opponent is asked')
                    .toContain('Deny');
                expect(waiting.timerOf(active)).withContext('the requester, paused')
                    .toEqual({ turnTimeRemainingSeconds: 18, mainTimeRemainingSeconds: 120, timeRemainingStatus: PlayerTimeRemainingStatus.NoAlert, isRunning: false });
                expect(waiting.timerOf(waiting)).withContext('the opponent, deciding')
                    .toEqual({ turnTimeRemainingSeconds: 20, mainTimeRemainingSeconds: 120, timeRemainingStatus: PlayerTimeRemainingStatus.NoAlert, isRunning: true });

                await harness.clock.advanceAsync(10_000);
                await waiting.clickButtonAsync('Deny');

                expect(waiting.timerOf(active)).toEqual({ turnTimeRemainingSeconds: 18, mainTimeRemainingSeconds: 120, timeRemainingStatus: PlayerTimeRemainingStatus.NoAlert, isRunning: true });
                expect(waiting.timerOf(waiting).isRunning).toBeFalse();
                await harness.clock.advanceToDeadlineAsync(18_000, {
                    justBefore: () => {
                        expect(waiting.timerOf(active).turnTimeRemainingSeconds).toBe(18);
                    },
                    atDeadline: () => {
                        expect(waiting.timerOf(active).turnTimeRemainingSeconds).withContext('the requester\'s main time starts')
                            .toBeNull();
                    },
                });
            });

            it('gives the requester no time back when the opponent allows it', async function () {
                const { harness } = contextRef;
                const { owner, guest } = await harness.startLiveGameAsync();
                const { active, waiting } = await harness.playThroughSetupAsync(owner, guest);
                await harness.clock.advanceAsync(turnTimeMs + 30_000);

                await active.quickUndoAsync();
                await harness.clock.advanceAsync(10_000);
                await waiting.clickButtonAsync('Allow');

                expect(waiting.gameChat.map((entry) => entry.text)).toContain(`${active.username} has rolled back to their previous action`);
                expect(waiting.timerOf(active)).withContext('on the main time it had, with the 30 s spent still spent')
                    .toEqual({ turnTimeRemainingSeconds: null, mainTimeRemainingSeconds: 90, timeRemainingStatus: PlayerTimeRemainingStatus.NoAlert, isRunning: true });
            });
        });

        describe('a player\'s messages', function () {
            it('leaves a player\'s timer alone when they send anything that does not answer their prompt', async function () {
                const { harness } = contextRef;
                const { owner, guest } = await harness.startLiveGameAsync({ authenticated: true }, { authenticated: true });
                const { active, waiting } = await harness.playThroughSetupAsync(owner, guest);
                await harness.clock.advanceAsync(10_000);

                await active.sendGameChatAsync('one moment');
                await active.sendChatMessageAsync('still here');
                await active.typingStateAsync(true);
                await active.toggleOptionSettingAsync(PlayerOptionSetting.AutoSingleTarget, true);
                await active.reportScreenResolutionAsync(1920, 1080);
                await active.retransmitGameMessagesAsync(0, 1);
                await active.clickCardAsync(active.gameState.players[waiting.id].base.uuid);

                expect(waiting.gameChatFrom(active)).withContext('the messages arrived')
                    .toContain('one moment');
                expect(waiting.timerOf(active).turnTimeRemainingSeconds).toBe(10);
                await harness.clock.advanceToDeadlineAsync(10_000, {
                    justBefore: () => {
                        expect(waiting.timerOf(active).turnTimeRemainingSeconds).toBe(10);
                    },
                    atDeadline: () => {
                        expect(waiting.timerOf(active).turnTimeRemainingSeconds).withContext('main time starts 20 s after the action did')
                            .toBeNull();
                    },
                });
            });
        });

        describe('the undo offered when a cost can no longer be paid', function () {
            it('gives the player back none of the turn time they had used', async function () {
                const { harness } = contextRef;
                // the board of `CostPaymentRecovery` (test/scenarios/undo): Queen Amidala and The Starhawk share the Mandalorian
                // trait from Foundling, so Queen Amidala can defeat The Starhawk to prevent damage from The Marauder, whose cost
                // of 6 can only be paid while The Starhawk halves it
                const { player1, player2 } = await harness.startScriptedGameAsync({
                    phase: 'action',
                    player1: {
                        leader: 'hera-syndulla#spectre-two',
                        hand: ['the-marauder#a-new-home'],
                        groundArena: ['battlefield-marine', { card: 'queen-amidala#championing-her-people', upgrades: ['foundling'] }],
                        spaceArena: [{ card: 'the-starhawk#prototype-battleship', upgrades: ['foundling'] }],
                        resources: 3,
                    },
                }, { undoMode: UndoMode.Request, actionTimers: true });
                await harness.clock.advanceAsync(5_000);

                await player1.clickCardAsync(player1.cardNamed('The Marauder').uuid);
                await player1.clickCardAsync(player1.cardNamed('Queen Amidala').uuid);
                await player1.clickButtonAsync('Done');
                await player1.clickButtonAsync('Trigger');
                await player1.clickCardAsync(player1.cardNamed('The Starhawk').uuid);
                expect(player1.prompt.menuTitle).toBe('You can no longer pay the cost for The Marauder');

                await player1.clickButtonAsync('Undo');

                expect(player1.hand.map((card) => card.name)).withContext('back at the start of the action')
                    .toContain('The Marauder');
                expect(player2.timerOf(player1)).toEqual(jasmine.objectContaining({ turnTimeRemainingSeconds: (turnTimeMs - 5_000) / 1000, isRunning: true }));
            });
        });
    }, { config: { actionTimersEnabled: true } });
});
