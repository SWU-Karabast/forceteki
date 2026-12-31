import { PromptType } from '../../../server/game/core/gameSteps/PromptInterfaces';
import type { IUser } from '../../../server/Settings';
import path from 'path';
import request from 'supertest';
import type { Response as SupertestResponse } from 'supertest';
import { v4 as uuid } from 'uuid';

import { DeckValidator } from '../../../server/utils/deck/DeckValidator';
import type { IQueueFormatKey } from '../../../server/gamenode/QueueHandler';
import type { ISwuDbFormatDecklist } from '../../../server/utils/deck/DeckInterfaces';
import type { IScriptedGameOptions } from '../../../server/gamenode/Lobby';
import type { FeatureFlagDefinitions } from '../../../server/utils/featureFlags/FeatureFlags';
import { Lobby } from '../../../server/gamenode/Lobby';
import { AnonymousUser } from '../../../server/utils/user/User';
import { DecklistFixtures } from './DecklistFixtures';
import type { FakeDynamoDbService, ISeededAccount } from './FakeDynamoDbService';
import { premierBestOfOne } from './MatchConfigs';
import type { IRegisteredRoute, IRouteRecording, RouteMethod } from './RouteRecorder';
import { recordRegisteredRoutes } from './RouteRecorder';
import { overrideEnv } from './ServerTestEnv';
import type { DatabaseSeeder, ITestGameServerSetup, TestConfigOverrides } from './TestGameServer';
import { TestGameServer } from './TestGameServer';
import type { TestScheduler } from './TestScheduler';
import type { FakeHttpClient } from './FakeHttpClient';
import type { ITestClientOptions } from './TestClient';
import { TestClient } from './TestClient';

/** What a spec can ask of {@link ServerTestHarness.createAsync}; every field is optional. */
export interface IServerTestOptions {

    /** Behavioural switches that differ from the deployed-environment defaults (see `buildTestConfig`). */
    config?: TestConfigOverrides;

    /**
     * The database behind the server. By default the server has the database-backed services a
     * deployed one has - roles, settings, cosmetics, mod actions and a user store - over an empty
     * in-memory fake, readable and seedable as {@link ServerTestHarness.db}.
     *
     * `true` (the default) is an empty fake; a function seeds a fresh one before the server starts (the
     * services read roles, settings and mod actions once at startup, then only on their refresh
     * interval); an instance is used as is, for a spec that builds a single harness and holds the fake
     * itself. `false` gives the server no database, which is how a local dev box runs: no role can be
     * granted, no account can be looked up, and so no client can be logged in.
     */
    database?: boolean | DatabaseSeeder | FakeDynamoDbService;

    /**
     * `process.env` entries to set for the life of this harness (`undefined` deletes one), restored on
     * shutdown. For a production-like server (`ENVIRONMENT: 'production'`, which also needs a
     * {@link database}) or an unset secret. See {@link overrideEnv} for what can and cannot be changed
     * this way.
     */
    env?: Record<string, string | undefined>;

    /** Record every route the server registers, readable as {@link ServerTestHarness.routes}. */
    recordRoutes?: boolean;

    /**
     * Where the virtual clock starts, for behaviour tied to calendar dates (e.g. retention buckets that
     * only exist from a given month). Defaults to the {@link TestScheduler} default.
     */
    clockStart?: Date;

    /**
     * The feature flags the server knows, in place of production's, so a spec of the flag system has flags to
     * work with whatever production defines.
     */
    featureFlags?: FeatureFlagDefinitions<string>;
}

/** How {@link ServerTestHarness.openLobbyAsync} and the builders on top of it set a custom lobby up. */
export interface ILobbyOptions {

    /** A private lobby is joined by its link; a public one through `join-lobby`, as the lobby browser does. Default public. */
    isPrivate?: boolean;

    /** Format, card pool and games to win. Default premier best-of-one. */
    config?: Readonly<IQueueFormatKey>;

    /** The owner's deck. Default {@link DecklistFixtures.validDecklist}. */
    deck?: ISwuDbFormatDecklist;

    /** The lobby's name. Default {@link ServerTestHarness.uniqueLobbyName}. */
    lobbyName?: string;
}

/** What {@link ServerTestHarness.startLiveGameAsync} can be asked for beyond {@link ILobbyOptions}. */
export interface ILiveGameOptions extends ILobbyOptions {

    /** The guest's deck, which it picks once it is in the lobby. Default {@link DecklistFixtures.validDecklist}. */
    guestDeck?: ISwuDbFormatDecklist;
}

/** A custom lobby with its two players, both connected. */
export interface ILobbyWithGuest {
    owner: TestClient;
    guest: TestClient;
    lobbyId: string;
}

/**
 * The two players of a game that has just started: the one its first prompt waits on, choosing the initiative (the
 * winner of the flip), and the other. Throws if neither has that choice.
 */
export function initiativeChooserOf(player1: TestClient, player2: TestClient): { chooser: TestClient; other: TestClient } {
    const chooser = [player1, player2].find((player) => player.prompt.promptType === PromptType.Initiative);
    if (!chooser) {
        throw new Error(`neither user ${player1.id} nor user ${player2.id} has the initiative choice`);
    }

    return { chooser, other: chooser === player1 ? player2 : player1 };
}

/** The two players of a scripted game, seated as the board's `player1` and `player2`. */
export interface IScriptedGame {
    lobbyId: string;
    player1: TestClient;
    player2: TestClient;
}

/** The two players of a game at its first action, from {@link ServerTestHarness.playThroughSetupAsync}. */
export interface IPlayersAtFirstAction {

    /** The player taking the first action: the one who won the flip and took the initiative. */
    active: TestClient;

    /** The other player, waiting for the first action. */
    waiting: TestClient;
}

/**
 * Identity a test client presents to the API. Mirrors the payload the real client builds in
 * `getUserPayload`, which is a bare `{ id, username }` object for anonymous users.
 */
export type ITestUserPayload = Pick<IUser, 'id' | 'username'>;

/**
 * The card data and deck validator are expensive to build (the validator reads every card), so they
 * are constructed once per jasmine worker and shared by every harness instance.
 */
let sharedSetup: ITestGameServerSetup | undefined;

async function getSharedSetupAsync(): Promise<ITestGameServerSetup> {
    if (!sharedSetup) {
        // GameStateBuilder is untyped CommonJS, so it is pulled in with require rather than import
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const GameStateBuilder = require(path.resolve(__dirname, '../GameStateBuilder.js'));
        const testGameBuilder = new GameStateBuilder();

        sharedSetup = {
            testGameBuilder,
            deckValidator: await DeckValidator.createAsync(testGameBuilder.cardDataGetter),
        };
    }

    return sharedSetup;
}

/**
 * Bundles the pieces a spec needs to drive a {@link TestGameServer}: an HTTP client pointed at it,
 * and decklist fixtures built from the same card data the server is using.
 *
 * Create one per spec via {@link ServerTestHarness.createAsync} and release it with
 * {@link shutdownAsync}, which leaves the process with no timers or sockets still open.
 */
export class ServerTestHarness {
    private lobbyNameCounter = 0;

    /** Guards against the double shutdown that happens when a spec tears down and `afterEach` follows. */
    private hasShutDown = false;

    private constructor(
        public readonly server: TestGameServer,
        public readonly decklists: DecklistFixtures,
        private readonly restoreEnv: () => void,
        private readonly routeRecording?: IRouteRecording
    ) {}

    public static async createAsync(options: IServerTestOptions = {}): Promise<ServerTestHarness> {
        // applied first, because the server reads some of it while it is constructed (which routes it
        // registers) and the rest while it serves requests
        const restoreEnv = overrideEnv(options.env ?? {});

        try {
            // Outside development the real database service is no longer skipped, so a server built
            // without a stand-in would try to reach DynamoDB (and fail on missing credentials) from its
            // field initialisers, as unhandled rejections nobody can attribute to the spec.
            const database = options.database ?? true;
            if (process.env.ENVIRONMENT !== 'development' && !database) {
                throw new Error(`ServerTestHarness: ENVIRONMENT is '${process.env.ENVIRONMENT}', so the server would reach for the real DynamoDB service - give the harness a database to stand in for it`);
            }

            const setup = await getSharedSetupAsync();

            // routes are registered during construction, so recording has to start before it
            const routeRecording = options.recordRoutes ? recordRegisteredRoutes() : undefined;

            const server = await TestGameServer.startAsync(setup, { config: options.config, database, clockStart: options.clockStart, featureFlags: options.featureFlags });

            return new ServerTestHarness(
                server,
                new DecklistFixtures(setup.deckValidator),
                restoreEnv,
                routeRecording
            );
        } catch (error) {
            restoreEnv();
            throw error;
        }
    }

    /** An HTTP client pointed at this harness's server. */
    public get api(): ReturnType<typeof request> {
        return request(this.server.baseUrl);
    }

    /**
     * The fake DynamoDB behind this harness's server: seed accounts, roles, settings and mod actions
     * before acting, and read back what the server stored. Not available when the harness was created
     * with `{ database: false }`.
     */
    public get db(): FakeDynamoDbService {
        const db = this.server.testDatabase;
        if (!db) {
            throw new Error('ServerTestHarness: this harness has no database - it was created with { database: false }');
        }

        return db;
    }

    /**
     * Every route the server registered. Only available when the harness was created with `{ recordRoutes: true }`.
     * Throws if the server registered a route in a form the recorder cannot see, rather than return a list
     * that looks complete and is not.
     */
    public get routes(): readonly IRegisteredRoute[] {
        if (!this.routeRecording) {
            throw new Error('ServerTestHarness: routes were not recorded - create the harness with { recordRoutes: true }');
        }

        this.routeRecording.assertComplete();

        return this.routeRecording.routes;
    }

    /**
     * The fake standing in for outbound calls the server makes to external stat sites (SWUStats,
     * SWUBase) - the opposite direction from {@link api}. Assert on
     * `statsHttpClient.requests`/`requestsTo(...)` to check what was sent, and configure
     * `statsHttpClient.setResponse(...)` to control what the handler sees back.
     */
    public get statsHttpClient(): FakeHttpClient {
        return this.server.testHttpClient;
    }

    /**
     * The virtual clock driving every timer in the server and its lobbies. Advance it to exercise
     * anything time-dependent - disconnect grace periods, countdowns, heartbeats, cleanup passes -
     * instantly and deterministically.
     */
    public get clock(): TestScheduler {
        return this.server.testScheduler;
    }

    /**
     * Tasks on {@link clock} that belong to the database-backed services' refresh timers, counted once, when the
     * harness started (each service keeps one timer, so the count does not change). They outlive the server's own
     * shutdown until the harness stops them, so a spec that checks what the server left scheduled part-way through a
     * shutdown expects this many rather than 0.
     */
    public get databaseTaskCount(): number {
        return this.server.databaseTaskCount;
    }

    /**
     * A distinct anonymous identity. Ids are unique per harness so one spec's users can never
     * collide in the server's user/lobby bookkeeping.
     */
    public anonymousUser(): ITestUserPayload {
        const id = uuid();
        return { id, username: AnonymousUser.usernameForId(id) };
    }

    /** A lobby name unique within this harness, for locating lobbies via `/api/available-lobbies`. */
    public uniqueLobbyName(prefix = 'test-lobby'): string {
        this.lobbyNameCounter++;
        return `${prefix}-${this.lobbyNameCounter}`;
    }

    /**
     * A simulated client bound to this harness, anonymous by default. Ids are unique per harness for
     * the same reason {@link anonymousUser}'s are, unless the client is a seeded `account`, whose id
     * is the account's.
     */
    public createClient(options: ITestClientOptions = {}): TestClient {
        // UUIDs, like real account ids and the anonymous ids the real client generates
        return TestClient.create(this, options.account?.id ?? uuid(), options);
    }

    /**
     * A client signed in as `account` the way the FE does: the session token alone, so the server looks
     * the account up. Seeds a new account when none is given. Needs the harness's database (the
     * default; see {@link IServerTestOptions.database}).
     */
    public createAccountClient(account: ISeededAccount = this.db.seedAccount()): TestClient {
        return this.createClient({ authenticated: true, account });
    }

    /**
     * An API call with exactly the credentials given: a `Cookie` header, any other headers and a JSON
     * body, and nothing else - no client, no `user` payload unless the body carries one. For specs about
     * what the server does with credentials of any shape, including ones no real client would send.
     */
    public async requestAsync(
        method: RouteMethod,
        path: string,
        options: { cookie?: string; headers?: Record<string, string>; body?: Record<string, unknown> } = {}
    ): Promise<SupertestResponse> {
        let call = this.api[method](path);
        if (options.cookie) {
            call = call.set('Cookie', options.cookie);
        }
        if (options.headers) {
            call = call.set(options.headers);
        }

        return method === 'get' ? await call : await call.send(options.body ?? {});
    }

    /**
     * Takes two clients through a quick match: both enter the queue, connect their sockets and wait out
     * the quick-lobby countdown, leaving a started game. Each side is either a client already made
     * with {@link createClient} or the options to make one with. Returns them with the quick lobby's id.
     *
     * Throws, rather than failing an expectation, if either side is refused by the queue or no game
     * starts, so the cause shows up in the spec that asked for the game.
     */
    public async startQuickGameAsync(
        first: ITestClientOptions | TestClient = {},
        second: ITestClientOptions | TestClient = {},
        config: Readonly<IQueueFormatKey> = premierBestOfOne
    ): Promise<{ first: TestClient; second: TestClient; lobbyId: string }> {
        const match = await this.matchQuickLobbyAsync(first, second, config);

        await this.clock.advanceAsync(Lobby.QuickLobbyCountdownMs);

        for (const client of [match.first, match.second]) {
            if (!client.gameState) {
                throw new Error(`startQuickGameAsync: no game had started for user ${client.id} after the ${Lobby.QuickLobbyCountdownMs}ms countdown`);
            }
        }

        return match;
    }

    /**
     * The first half of {@link startQuickGameAsync}: both clients enter the queue and connect their sockets, which matches
     * them in a quick lobby whose countdown has begun but whose game has not started. Advancing the clock by
     * `Lobby.QuickLobbyCountdownMs` then starts it. Throws if either side is refused by the queue.
     */
    public async matchQuickLobbyAsync(
        first: ITestClientOptions | TestClient = {},
        second: ITestClientOptions | TestClient = {},
        config: Readonly<IQueueFormatKey> = premierBestOfOne
    ): Promise<{ first: TestClient; second: TestClient; lobbyId: string }> {
        const clients = [first, second].map((side) => (side instanceof TestClient ? side : this.createClient(side)));

        for (const client of clients) {
            const response = await client.enterQueueAsync({ deck: this.decklists.validDecklist(), ...config });
            if (response.status !== 200) {
                throw new Error(`matchQuickLobbyAsync: user ${client.id} was refused by the queue: ${response.status} ${JSON.stringify(response.body)}`);
            }

            await client.connectAsync();
        }

        return { first: clients[0], second: clients[1], lobbyId: clients[0].lobbyId };
    }

    /**
     * Has `owner` (a client already made with {@link createClient}, or the options to make one with) create a
     * custom lobby and, unless `connect` is false, connect its socket to it. Returns the owner, whose
     * {@link TestClient.lobbyId} is then the lobby's link for someone else to join by. With `connect: false`
     * the lobby exists only as the server's record of the `create-lobby` call: the owner has no seat yet.
     *
     * Throws, rather than failing an expectation, if the server refuses the lobby.
     */
    public async openLobbyAsync(
        owner: ITestClientOptions | TestClient = {},
        options: ILobbyOptions & { connect?: boolean } = {}
    ): Promise<TestClient> {
        const client = owner instanceof TestClient ? owner : this.createClient(owner);

        const response = await client.createLobbyAsync({
            lobbyName: options.lobbyName ?? this.uniqueLobbyName(),
            deck: options.deck ?? this.decklists.validDecklist(),
            isPrivate: options.isPrivate ?? false,
            ...(options.config ?? premierBestOfOne),
        });
        if (response.status !== 200) {
            throw new Error(`openLobbyAsync: user ${client.id} was refused a lobby: ${response.status} ${JSON.stringify(response.body)}`);
        }

        if (options.connect ?? true) {
            await client.connectAsync();
        }

        return client;
    }

    /**
     * A custom lobby with two players in it, both connected: `owner` opens it, and `guest` joins the way the
     * real client would for that kind of lobby - `join-lobby` and then a socket for a public one, a socket
     * carrying the link for a private one. Each side is a client already made with {@link createClient} or
     * the options to make one with.
     *
     * Throws, rather than failing an expectation, if either step is refused or the guest is not seated.
     */
    public async createLobbyWithGuestAsync(
        owner: ITestClientOptions | TestClient = {},
        guest: ITestClientOptions | TestClient = {},
        options: ILobbyOptions = {}
    ): Promise<ILobbyWithGuest> {
        const ownerClient = await this.openLobbyAsync(owner, options);
        const guestClient = guest instanceof TestClient ? guest : this.createClient(guest);
        const lobbyId = ownerClient.lobbyId;

        if (options.isPrivate) {
            await guestClient.connectAsync({ lobbyId });
        } else {
            const joined = await guestClient.joinLobbyAsync(lobbyId);
            if (joined.status !== 200) {
                throw new Error(`createLobbyWithGuestAsync: user ${guestClient.id} was refused the lobby: ${joined.status} ${JSON.stringify(joined.body)}`);
            }
            await guestClient.connectAsync();
        }

        if (!guestClient.lobbyState?.users?.some((user: { id: string }) => user.id === guestClient.id)) {
            throw new Error(`createLobbyWithGuestAsync: user ${guestClient.id} connected but was not seated in lobby ${lobbyId}`);
        }

        return { owner: ownerClient, guest: guestClient, lobbyId };
    }

    /**
     * A custom-lobby game in progress, reached the way two players reach one: {@link createLobbyWithGuestAsync},
     * then the guest picks its deck (`change-deck`), both mark themselves ready, and the owner starts the game.
     * The counterpart of {@link startQuickGameAsync} for a lobby game. End it with {@link TestClient.concedeAsync}.
     *
     * Throws, rather than failing an expectation, if any step is refused or no game starts.
     */
    public async startLiveGameAsync(
        owner: ITestClientOptions | TestClient = {},
        guest: ITestClientOptions | TestClient = {},
        options: ILiveGameOptions = {}
    ): Promise<ILobbyWithGuest> {
        const lobby = await this.createLobbyWithGuestAsync(owner, guest, options);
        await this.startLobbyGameAsync(lobby, options.guestDeck);
        return lobby;
    }

    /**
     * Starts the first game of a lobby from {@link createLobbyWithGuestAsync}, the way {@link startLiveGameAsync} does: the
     * guest picks its deck (`change-deck`, default {@link DecklistFixtures.validDecklist}), both mark themselves ready, and
     * the owner starts the game. For a spec that does something in the lobby before its game starts.
     *
     * Throws, rather than failing an expectation, if any step is refused or no game starts.
     */
    public async startLobbyGameAsync(lobby: ILobbyWithGuest, guestDeck: ISwuDbFormatDecklist = this.decklists.validDecklist()): Promise<void> {
        const deckChanged = await lobby.guest.changeDeckAsync(lobby.lobbyId, guestDeck);
        if (deckChanged.status !== 200) {
            throw new Error(`startLobbyGameAsync: user ${lobby.guest.id} was refused its deck: ${deckChanged.status} ${JSON.stringify(deckChanged.body)}`);
        }

        await lobby.owner.setReadyStatusAsync(true);
        await lobby.guest.setReadyStatusAsync(true);
        await lobby.owner.startGameAsync();

        for (const client of [lobby.owner, lobby.guest]) {
            if (!client.gameState) {
                throw new Error(`startLobbyGameAsync: no game had started for user ${client.id} in lobby ${lobby.lobbyId}`);
            }
        }
    }

    /**
     * A game built from `setup`, a board in the `setupTestAsync` schema, played by two new anonymous clients over real
     * sockets: the way `start-test-game` builds a test game, but with the spec's own board and players, played as
     * `options` say (`IScriptedGameOptions`: the undo policy, whether the players have action timers, and whether the game
     * is a best-of-three set's, its first or, given the earlier games' results, a later one). Use it for a situation a game
     * from its setup would take many moves to reach. Without action timers, as a test game, the game pushes no state on
     * its own: each player is sent the state after every command, as in any game.
     *
     * Throws, rather than failing an expectation, if either player is not sent the game, or if `setup` gives the undo
     * mode (`enableConfirmationToUndo`), which a spec gives as `options.undoMode`.
     */
    public async startScriptedGameAsync(setup: SwuSetupTestOptions, options: IScriptedGameOptions = {}): Promise<IScriptedGame> {
        if (setup.enableConfirmationToUndo != null) {
            throw new Error('startScriptedGameAsync: give the undo mode as `options.undoMode`, not as the setup\'s enableConfirmationToUndo');
        }
        const player1 = this.createClient();
        const player2 = this.createClient();
        // the server makes each player's user from their client's identity, as it does for their socket
        const userOf = (client: TestClient) => this.server.getUserFactory().createAnonymousUserFromQuery({ user: JSON.stringify(client.userPayload()) });

        const lobby = await this.server.startScriptedGameAsync(setup, userOf(player1), userOf(player2), options);
        for (const client of [player1, player2]) {
            await client.connectAsync();
            if (!client.gameState) {
                throw new Error(`startScriptedGameAsync: user ${client.id} was not sent the game in lobby ${lobby.id}`);
            }
        }

        return { lobbyId: lobby.id, player1, player2 };
    }

    /**
     * Plays a game that has just started ({@link startLiveGameAsync}, {@link startQuickGameAsync}) through its setup phase
     * the way two players would: whoever won the flip takes the initiative (or gives it to `first`, when a spec needs a
     * given player to act first), both keep their hands, and each puts the first two cards of their hand into their
     * resources. Returns once the first action is up.
     *
     * Throws, rather than failing an expectation, if a prompt is not the one expected.
     */
    public async playThroughSetupAsync(player1: TestClient, player2: TestClient, first?: TestClient): Promise<IPlayersAtFirstAction> {
        if (first != null && first !== player1 && first !== player2) {
            throw new Error(`playThroughSetupAsync: user ${first.id} is not one of the game's players`);
        }
        const { chooser } = initiativeChooserOf(player1, player2);
        const active = first ?? chooser;
        const waiting = active === player1 ? player2 : player1;

        await chooser.clickButtonAsync(active === chooser ? 'Yourself' : 'Opponent');
        for (const player of [active, waiting]) {
            await player.clickButtonAsync('Keep');
        }
        for (const player of [active, waiting]) {
            for (const card of player.hand.slice(0, 2)) {
                await player.clickCardAsync(card.uuid);
            }
            await player.clickButtonAsync('Confirm Resources');
        }

        if (active.prompt.promptType !== PromptType.ActionWindow) {
            throw new Error(`playThroughSetupAsync: user ${active.id} was not given the first action; their prompt is '${active.prompt.menuTitle}'`);
        }

        return { active, waiting };
    }

    public async shutdownAsync(): Promise<void> {
        if (this.hasShutDown) {
            return;
        }

        this.hasShutDown = true;

        try {
            await this.server.shutdownAsync();
        } finally {
            this.restoreEnv();
        }

        // structural rather than remembered: a spec that never calls this would otherwise pass while
        // background work was failing on every tick
        this.assertNoScheduledErrors();

        // the server, its lobbies and the database-backed services all keep timers on this clock; a task still
        // pending here means one of them was not stopped, and would leak into whatever runs next
        if (this.clock.pendingTaskCount !== 0) {
            throw new Error(`ServerTestHarness: ${this.clock.pendingTaskCount} scheduled task(s) were still pending after shutdown`);
        }
    }

    /**
     * Fails if any scheduled callback threw during the spec.
     *
     * The scheduler deliberately swallows these so that one failure cannot take the node down, which
     * means a spec would otherwise pass while background work was failing every tick.
     */
    public assertNoScheduledErrors(): void {
        this.clock.assertNoCapturedErrors();
    }
}
