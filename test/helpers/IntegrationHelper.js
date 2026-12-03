/* global describe, beforeEach, jasmine */
/* eslint camelcase: 0, no-invalid-this: 0 */

const { Contract } = require('../../server/game/core/utils/Contract.js');
const TestSetupError = require('./TestSetupError.js');
const { formatPrompt } = require('./Util.js');

require('./ObjectFormatters.js');

const GameFlowWrapper = require('./GameFlowWrapper.js');
const Util = require('./Util.js');
const GameStateBuilder = require('./GameStateBuilder.js');
const DeckBuilder = require('./DeckBuilder.js');
const { cards } = require('../../server/game/cards/Index.js');
const CardHelpers = require('../../server/game/core/card/CardHelpers.js');
const { SnapshotType, PhaseName } = require('../../server/game/core/Constants.js');
const { UndoMode } = require('../../server/game/core/snapshot/SnapshotManager.js');
const { QuickUndoAvailableState } = require('../../server/game/core/snapshot/SnapshotInterfaces.js');
const { RevealLog, StepRecorder, checkSwuPgnRoundTrip } = require('./SwuPgnRoundTrip.js');

// enabled via the `ENABLE_UNDO_ALL_TESTS` env var (see the `test-undo` npm scripts) to run the
// whole suite in undo mode (each test runs, rolls back, then runs again)
const ENABLE_UNDO_ALL_TESTS = process.env.ENABLE_UNDO_ALL_TESTS === 'true';

// enabled via `SWUPGN_ROUNDTRIP=true` (see the `test-swupgn-roundtrip` npm script): after each test, the SWU-PGN
// writer's records must replay to its board, every view must validate, every attribute must be registered for its
// entity, no view may name a hidden card its seat was not shown, and the writer must have counted no error
const SWUPGN_ROUNDTRIP = process.env.SWUPGN_ROUNDTRIP === 'true';

// this is a hack to get around the fact that our method for checking spec failures doesn't work in parallel mode
if (!jasmine.getEnv().configuration().random) {
    jasmine.getEnv().addReporter({
        specStarted(result) {
            jasmine.getEnv().currentSpec = result;
        },
        specDone() {
            jasmine.getEnv().currentSpec = null;
        }
    });
}

const gameStateBuilder = new GameStateBuilder();

function buildStartOfTestSnapshot(game) {
    if (game.currentPhase === PhaseName.Setup) {
        return {
            type: SnapshotType.Phase,
            PhaseName: PhaseName.Setup
        };
    }

    const activePlayer = game.getActivePlayer();

    return {
        player: activePlayer,
        snapshotId: game.takeManualSnapshot(activePlayer)
    };
}

global.integration = function (definitions, enableUndo = false) {
    describe('- integration -', function () {
        /**
         * @type {SwuTestContextRef}
         */
        const contextRef = {
            context: null,
            setupTestAsync: async function (options) {
                await this.context.setupTestAsync(options);
            }
        };
        beforeEach(function () {
            process.env.ENVIRONMENT = 'development';

            var gameRouter = jasmine.createSpyObj('gameRouter', ['gameWon', 'playerLeft', 'handleError', 'handleGameEnd', 'handleUndoGameEnd']);
            gameRouter.handleError.and.callFake((game, error) => {
                throw error;
            });

            const gameFlowWrapper = new GameFlowWrapper(
                gameStateBuilder.cardDataGetter,
                gameRouter,
                { id: '111', username: 'player1', settings: { optionSettings: { autoSingleTarget: false } } },
                { id: '222', username: 'player2', settings: { optionSettings: { autoSingleTarget: false } } },
                enableUndo ? UndoMode.Full : UndoMode.Disabled
            );

            /** @type {SwuTestContext} */
            const newContext = {};
            this.contextRef = contextRef;
            contextRef.context = newContext;

            contextRef.snapshot = {
                getCurrentSnapshotId: () => gameFlowWrapper.snapshotManager?.currentSnapshotId,
                getCurrentSnapshottedAction: () => gameFlowWrapper.snapshotManager?.currentSnapshottedAction,
                rollbackToSnapshot: (settings, requestingPlayerId) => {
                    let playerId = requestingPlayerId;
                    if (!playerId) {
                        playerId = settings.playerId ?? '111';
                    }

                    const result = newContext.game.rollbackToSnapshot(playerId, settings);

                    if (result) {
                        newContext.game.continue();
                    }

                    return result;
                },
                quickRollback: (playerId) => {
                    newContext.game.rollbackToSnapshot(playerId, { type: SnapshotType.Quick, playerId });
                    newContext.game.continue();
                },
                countAvailableActionSnapshots: (playerId) => newContext.game.countAvailableActionSnapshots(playerId),
                countAvailableManualSnapshots: (playerId) => newContext.game.countAvailableManualSnapshots(playerId),
                hasAvailableQuickSnapshot: (playerId) => newContext.game.hasAvailableQuickSnapshot(playerId) === QuickUndoAvailableState.FreeUndoAvailable,
                availableQuickSnapshotState: (playerId) => newContext.game.hasAvailableQuickSnapshot(playerId),
                takeManualSnapshot: (playerId) => newContext.game.takeManualSnapshot(playerId),
                quickRollbackRequiresConfirmation: (playerId) => {
                    const rollbackInformation = newContext.game.snapshotManager.getRollbackInformation({ type: SnapshotType.Quick, playerId });
                    return newContext.game.confirmationRequiredForRollback(playerId, rollbackInformation);
                }
            };

            gameStateBuilder.attachTestInfoToObj(this, gameFlowWrapper, 'player1', 'player2');
            gameStateBuilder.attachTestInfoToObj(newContext, gameFlowWrapper, 'player1', 'player2');

            if (SWUPGN_ROUNDTRIP && newContext.game.swuPgnWriter) {
                newContext.swuPgnRevealLog = new RevealLog();
                newContext.swuPgnRevealLog.install(newContext.game);
                newContext.swuPgnStepRecorder = new StepRecorder();
                newContext.swuPgnStepRecorder.install(newContext.game);
            }

            /**
             * @param {SwuSetupTestOptions} options
             */
            const setupGameStateWrapperAsync = async (options) => {
                const maxSetupCount = newContext.isUndoTest ? 2 : 1;

                if (newContext.setupCallCount >= maxSetupCount) {
                    throw new TestSetupError(`There have been ${newContext.setupCallCount + 1} calls to setupTestAsync during the course of this test case (expected at most ${maxSetupCount}). This usually indicates that a test case has setupTestAsync both in a beforeEach and in the body of the test case itself.`);
                }

                newContext.setupCallCount++;

                // Run the setup on the first pass of a test (including the initial run of an Undo test), but skip it during
                // an Undo test's rollback replay so we don't rebuild the board on top of the restored snapshot.
                // On the first pass we (re)take the start-of-test snapshot after each setup, so a test that overrides a
                // beforeEach board with its own setupTestAsync in the body snapshots the final board it actually runs against.
                if (!newContext.isUndoTest || !newContext.undoReplayInProgress) {
                    // the SWU-PGN writer benchmark's late-game workload times its games as production games: only the
                    // state watchers the game's own cards and the engine register, not every watcher in the library
                    await gameStateBuilder.setupGameStateAsync(newContext, options, { registerAllStateWatchers: process.env.SWUPGN_BENCHMARK !== 'late' });
                    gameStateBuilder.attachAbbreviatedContextInfo(newContext, contextRef);
                    // the writer restarted its records from this board, so the cards shown before it no longer count
                    newContext.swuPgnRevealLog?.reset();

                    newContext.hasSetupGame = true;

                    if (newContext.isUndoTest) {
                        contextRef.snapshot.startOfTestSnapshot = buildStartOfTestSnapshot(newContext.game);
                        // Chat isn't part of the rollback snapshot, so capture it here (at the same point the
                        // snapshot is taken) to restore after rollback. Capturing at setup time matters for tests
                        // whose setupTestAsync runs in the body: the "Round: N - <Phase>" banner is emitted here.
                        contextRef.snapshot.startOfTestChatMessages = newContext.game.gameChat.messages.slice();
                    }
                }
            };

            this.setupTestAsync = newContext.setupTestAsync = setupGameStateWrapperAsync;

            // used only for the "import all cards" test
            contextRef.buildImportAllCardsTools = () => ({
                deckBuilder: new DeckBuilder(gameStateBuilder.cardDataGetter),
                implementedCardsCtors: cards,
                unimplementedCardCtor: CardHelpers.createUnimplementedCard
            });
        });

        if (process.env.SWUPGN_PROJECTION_CHECK === '1') {
            // the SWU-PGN writer checks every flush's dirty projection against the full one: any mismatch (or other
            // writer failure) it counted fails the test, so a suite run with the check is the oracle over every spec
            afterEach(function() {
                const errors = contextRef.context?.game?.swuPgnWriter?.errors ?? 0;
                if (errors > 0) {
                    throw new TestSetupError(`The SWU-PGN writer counted ${errors} error(s) under SWUPGN_PROJECTION_CHECK=1 (a dirty projection that differs from the full one, or another writer failure). See the logged 'SWU-PGN: writer' error.`);
                }
            });
        }

        afterEach(function() {
            const { context } = contextRef;

            // this is a hack to get around the fact that our method for checking spec failures doesn't work in parallel mode
            const parallelMode = jasmine.getEnv().configuration().random;

            // if there were already exceptions in the test case, don't bother checking the prompts after
            if (
                !parallelMode && jasmine.getEnv().currentSpec.failedExpectations.some(
                    (expectation) => expectation.message.startsWith('Error:') ||
                      expectation.message.startsWith('TestSetupError:')
                )
            ) {
                return;
            }

            if (
                context.game.currentPhase === 'setup' || // Unresolved setup phase prompts are always ignored
                context.game.currentPhase === null
            ) {
                return;
            }

            if (
                !(context.game.currentPhase === 'action' && context.ignoreUnresolvedActionPhasePrompts) &&
                !(context.game.currentPhase === 'regroup' && !context.requireResolvedRegroupPhasePrompts)
            ) {
                checkPromptsResolvedAndStateSerializable(context, parallelMode);
            }

            if (SWUPGN_ROUNDTRIP && context.swuPgnRevealLog) {
                const problems = checkSwuPgnRoundTrip(context.game, context.swuPgnRevealLog, context.swuPgnStepRecorder);
                if (problems.length > 0) {
                    throw new TestSetupError(`SWU-PGN round-trip check (SWUPGN_ROUNDTRIP=true) found ${problems.length} problem(s):\n${problems.join('\n')}`);
                }
            }
        });

        definitions(contextRef);
    });
};

function checkPromptsResolvedAndStateSerializable(context, parallelMode) {
    const playersWithUnresolvedPrompts = [context.player1, context.player2]
        .filter((player) => player.currentPrompt().menuTitle !== 'Choose an action' && !player.currentPrompt().menuTitle.startsWith('Waiting for opponent'));

    if (playersWithUnresolvedPrompts.length > 0) {
        if (parallelMode) {
            throw new TestSetupError('The test ended with an unresolved prompt for one or both players. If the test had other errors / failures, disregard this error. Run the test in non-parallel mode for additional details.');
        }

        let activePromptsText = playersWithUnresolvedPrompts.map((player) =>
            `\n******* ${player.name.toUpperCase()} PROMPT *******\n${formatPrompt(player.currentPrompt(), player.currentActionTargets)}\n`
        ).join('');
        throw new TestSetupError(`The test ended with an unresolved prompt in ${context.game.currentPhase} phase for one or both players. Unresolved prompts:\n${activePromptsText}`);
    }
    try {
        context.game.captureGameState('any');
    } catch (error) {
        throw new TestSetupError('Failed to correctly serialize post-test game state', { error: { message: error.message, stack: error.stack } });
    }
}

const originalIntegration = global.integration;
global.undoIntegration = function (definitions) {
    originalIntegration(definitions, true);
};

const jit = it;
global.undoIt = function(expectation, assertion, timeout) {
    jit(expectation + ' (with Undo)', async function() {
        // Non-integration tests (e.g. plain unit tests) have no game context. When whole-suite undo
        // mode reassigns `global.it` to `undoIt`, those tests reach here without a `contextRef`, so
        // there's nothing to snapshot / roll back - just run the assertion once like a normal `it`.
        if (!this.contextRef) {
            await assertion();
            return;
        }

        /** @type {SwuTestContext} */
        const context = this.contextRef.context;
        const snapshotUtils = this.contextRef.snapshot;
        context.isUndoTest = true;
        context.undoReplayInProgress = false;

        // If the game setup was in a beforeEach before this was called, take a snapshot.
        if (context.hasSetupGame) {
            snapshotUtils.startOfTestSnapshot = buildStartOfTestSnapshot(context.game);
            snapshotUtils.startOfTestChatMessages = context.game.gameChat.messages.slice();
        }

        if (snapshotUtils.startOfTestSnapshot?.snapshotId === -1) {
            throw new Error('Snapshot ID invalid');
        }

        await assertion();
        if (snapshotUtils.startOfTestSnapshot?.snapshotId == null) {
            // Snapshot was taken outside of the Action Phase. Not worth testing en-masse, just let the test end assuming no issues on the first run.
            return;
        }
        const rolledBack = context.game.rollbackToSnapshotInternal({
            type: SnapshotType.Manual,
            playerId: snapshotUtils.startOfTestSnapshot.player.id,
            snapshotId: snapshotUtils.startOfTestSnapshot.snapshotId
        });
        if (!rolledBack) {
            // Probably want this to throw an error later, but for now this will let us filter out tests outside the scope vs tests that are actually breaking rollback.
            return;
        }

        // Chat isn't part of the rollback snapshot, so restore it to the start-of-test state captured
        // alongside the snapshot (see the buildStartOfTestSnapshot call sites).
        context.game.gameChat.messages = (snapshotUtils.startOfTestChatMessages ?? []).slice();

        context.undoReplayInProgress = true;
        await assertion();
    }, timeout);
};
global.undoFit = function(expectation, assertion, timeout) {
    fit(expectation + ' (with Undo)', async function() {
        /** @type {SwuTestContext} */
        const context = this.contextRef.context;
        const snapshotUtils = this.contextRef.snapshot;
        context.isUndoTest = true;
        context.undoReplayInProgress = false;

        // If the game setup was in a beforeEach before this was called, take a snapshot.
        if (context.hasSetupGame) {
            snapshotUtils.startOfTestSnapshot = buildStartOfTestSnapshot(context.game);
            snapshotUtils.startOfTestChatMessages = context.game.gameChat.messages.slice();
        }

        if (snapshotUtils.startOfTestSnapshot?.snapshotId === -1) {
            throw new Error('Snapshot ID invalid');
        }

        await assertion();
        if (snapshotUtils.startOfTestSnapshot?.snapshotId == null) {
            // Snapshot was taken outside of the Action Phase. Not worth testing en-masse, just let the test end assuming no issues on the first run.
            return;
        }
        const rolledBack = context.game.rollbackToSnapshotInternal({
            type: SnapshotType.Manual,
            playerId: snapshotUtils.startOfTestSnapshot.player.id,
            snapshotId: snapshotUtils.startOfTestSnapshot.snapshotId
        });
        if (!rolledBack) {
            // Probably want this to throw an error later, but for now this will let us filter out tests outside the scope vs tests that are actually breaking rollback.
            return;
        }

        context.game.gameChat.messages = (snapshotUtils.startOfTestChatMessages ?? []).slice();

        context.undoReplayInProgress = true;
        await assertion();
    }, timeout);
};

/**
 * A shortcut to repeat a test with a rollback in between, and optionally an alternate case afterwards
 * @param {SwuTestContextRef} contextRef
 * @param {() => void} assertion
 * @param {() => void} altAssertion
 */
global.rollback = function(contextRef, assertion, altAssertion) {
    const { context } = contextRef;

    const snapshotId = contextRef.snapshot.takeManualSnapshot(context.player1Object);
    expect(snapshotId).not.toBeUndefined('Snapshot ID was null, unable to rollback.');
    expect(snapshotId).not.toBeUndefined('Snapshot ID was undefined, unable to rollback.');
    expect(snapshotId).not.toBe(-1, 'Snapshot ID was -1, unable to rollback.');

    assertion();

    contextRef.snapshot.rollbackToSnapshot({
        type: 'manual',
        playerId: context.player1Object.id,
        snapshotId
    });

    assertion();

    if (altAssertion) {
        contextRef.snapshot.rollbackToSnapshot({
            type: 'manual',
            playerId: context.player1Object.id,
            snapshotId
        });
        altAssertion();
    }
};

if (ENABLE_UNDO_ALL_TESTS) {
    // Run every normal integration suite in undo mode (each test runs, rolls back, then runs again).
    global.integration = function (definitions) {
        originalIntegration(definitions, true);
    };
    global.it = global.undoIt;

    // Disable the dedicated undo test files. They already run in undo mode as part of the normal
    // suite, so re-running them here is redundant - the point of whole-suite mode is to exercise
    // the regular tests under undo. `undoIntegration` is the semantic marker for those files.
    // Register a pending spec (via `xit`, which is not reassigned to `undoIt`) so the enclosing
    // describe isn't left empty (jasmine errors on childless describes, particularly in parallel mode).
    global.undoIntegration = function () {
        xit('skipped in whole-suite undo mode (dedicated undo suite)');
    };
}