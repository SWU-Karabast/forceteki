import type { ParsedUrlQuery } from 'node:querystring';
import fs from 'fs';
import path from 'path';
import http from 'http';
import express, { type Response } from 'express';
import cors from 'cors';
import type { DefaultEventsMap, ExtendedError, Socket as IOSocket } from 'socket.io';
import { Server as IOServer } from 'socket.io';
import { constants as zlibConstants } from 'zlib';
import { getHeapSpaceStatistics, getHeapStatistics } from 'v8';
import { cpus, freemem } from 'os';
import {
    constants as NodePerfConstants,
    type EventLoopUtilization,
    type ELDHistogram,
    monitorEventLoopDelay,
    performance,
    PerformanceObserver
} from 'perf_hooks';
import { jsonOnlyLogger, logger } from '../logger';
import type { IScriptedGameOptions } from './Lobby';
import { Lobby, MatchmakingType } from './Lobby';
import Socket from '../socket';
import type { AuthenticatedUser, User } from '../utils/user/User';
import * as env from '../env';
import { requireEnvVars } from '../env';
import type { Deck } from '../utils/deck/Deck';
import type { CardDataGetter } from '../utils/cardData/CardDataGetter';
import { Contract } from '../game/core/utils/Contract';
import { LocalFolderCardDataGetter } from '../utils/cardData/LocalFolderCardDataGetter';
import { DeckValidator } from '../utils/deck/DeckValidator';
import { buildTestDecklist } from '../utils/deck/TestDecklistBuilder';
import { DeckSource, type IDeckValidationProperties, type ISwuDbFormatDecklist } from '../utils/deck/DeckInterfaces';
import { SwuDbDeckFetcher } from '../utils/deck/SwuDbDeckFetcher';
import { MeleeDeckFetcher } from '../utils/deck/MeleeDeckFetcher';
import { DeckFetchError } from '../utils/deck/DeckFetchError';
import { DeckLinkResolver } from '../utils/deck/DeckLinkResolver';
import type { IQueueFormatKey, QueuedPlayer } from './QueueHandler';
import { QueueHandler } from './QueueHandler';
import { isLobbyFormatKey, isQueueFormatKey } from './MatchConfigurations';
import { getMatchmakingSearchContext } from './MatchmakingRules';
import type { IMatchmakingSearchContext } from './MatchmakingRules';
import { authMiddleware, getSessionToken } from '../middleware/AuthMiddleWare';
import { NotStoredAdminError, ServerRoleUsersCache } from '../utils/ServerRoleUsersCache';
import { ServerSettingsCache } from '../utils/ServerSettingsCache';
import { FeatureFlagsCache, type IFeatureFlagState } from '../utils/featureFlags/FeatureFlagsCache';
import type { FeatureFlagDefinitions, FeatureFlagName } from '../utils/featureFlags/FeatureFlags';
import { featureFlagDefinitions, getClientFeatureFlagNames, isDefinedFeatureFlag } from '../utils/featureFlags/FeatureFlags';
import { signInRefusalCode, UserFactory } from '../utils/user/UserFactory';
import { validateUsernameFormat } from '../utils/user/UsernameRules';
import { DeckService } from '../utils/deck/DeckService';
import { userOrLobbyNameContainsProfanity } from '../utils/profanityFilter/ProfanityFilter';
import { SwuStatsHandler } from '../utils/statHandlers/SwuStatsHandler';
import { GameServerMetrics } from '../utils/GameServerMetrics';
import { EnumHelpers } from '../game/core/utils/EnumHelpers';
import { DiscordDispatcher } from './DiscordDispatcher';
import { checkServerRoleUserPrivileges } from '../utils/authUtils';
import { CosmeticAlreadyExistsError, CosmeticsService } from '../utils/cosmetics/CosmeticsService';
import { RegisteredCosmeticType } from '../utils/cosmetics/CosmeticsInterfaces';
import type { ICosmeticEntity } from '../utils/cosmetics/CosmeticsInterfaces';
import type { IActiveModActionCacheEntry,
    IModerationAction,
    IReportingDisabledState,
    IServerRoleUsersListsEntity,
    IUsernameChangesBlockedState } from '../services/DynamoDBInterfaces';
import { ModActionType } from '../services/DynamoDBInterfaces';
import {
    ModerationType,
    ServerRole,
    UsernameChangeSource
} from '../services/DynamoDBInterfaces';
import { RuntimeProfiler } from '../utils/profiler';
import { GamesToWinMode } from '../game/core/Constants';
import { CardPool, MatchmakingCompetitivenessPreference, SwuGameFormat } from '../game/core/Constants';
import { SwuBaseHandler } from '../utils/statHandlers/SwuBaseHandler';
import { RefreshTokenSource } from '../utils/statHandlers/StatHandlerTypes';
import { ModActionService } from '../utils/ModActionService';
import { ModActionSubmissionHandler } from '../utils/ModActionSubmissionHandler';
import { PlayerReportService } from '../utils/PlayerReportService';
import type { IModerator, PlayerReportStatusUpdate, PlayerReportUpdateResult, ReportActionTargetError } from '../utils/PlayerReportService';
import type { IPlayerReportListQuery } from '../utils/PlayerReportListCache';
import { InvalidReportCursorError } from '../utils/PlayerReportListCache';
import {
    CosmeticCreateRequestSchema,
    DeckNameSchema,
    FindUserSchema,
    ModActionCancelSchema,
    ModActionSubmitSchema,
    ModPlayerIdParamsSchema,
    PlayerReportIdParamsSchema,
    PlayerReportListQuerySchema,
    PlayerReportUpdateSchema,
    SaveDeckRequestSchema,
    ServerRoleChangeSchema,
    ServerSettingsUpdateSchema,
    FeatureFlagUpdateSchema
} from '../services/DynamoDBInterfaceSchemas';
import type { IScheduledTask, IScheduler } from '../utils/IScheduler';
import { minimumSchedulerDelayMs } from '../utils/IScheduler';
import { RealScheduler } from '../utils/RealScheduler';
import { SchedulerTaskScope } from '../utils/SchedulerTaskScope';
import { SlidingWindowRateLimiter } from '../utils/SlidingWindowRateLimiter';
import type { IGameNodeConfig } from './GameNodeConfig';
import type { IHttpClient } from '../utils/IHttpClient';
import { RealHttpClient } from '../utils/RealHttpClient';
import { buildGameNodeConfigFromEnvironment } from './GameNodeConfig';

/**
 * Represents additional Socket types we can leverage these later.
 */

export interface SocketData {
    manualDisconnect?: boolean;
    user?: User;
}

/**
 * The subset of a socket.io `Socket`'s surface that the game node's authentication and connection
 * handling depend on (including everything the `Socket` wrapper in `server/socket.js` needs).
 *
 * A real socket.io `Socket` satisfies this structurally, and so does the in-process fake socket the
 * test suite's fake transport uses, which lets {@link GameServer.authenticateSocketAsync} and
 * {@link GameServer.handleSocketConnectionAsync} - and therefore {@link GameServer.onConnectionAsync}
 * - run identically against either one.
 */
export interface IRawGameSocket {
    readonly id: string;
    readonly connected: boolean;
    data: SocketData;
    handshake: {
        auth: { token?: string };
        query: ParsedUrlQuery;
    };
    emit(event: string, ...args: any[]): boolean;
    on(event: string, listener: (...args: any[]) => void): this;
    removeAllListeners(event?: string): this;
    eventNames(): (string | symbol)[];
    disconnect(close?: boolean): this;
}

/** Result of {@link GameServer.authenticateSocketAsync}. */
export type ISocketAuthResult =
  | { success: true; user: User }
  | { success: false; errorMessage: string };

/**
 * Type guard for {@link ISocketAuthResult}.
 *
 * This project does not enable `strictNullChecks`, and TypeScript's control-flow narrowing for
 * discriminated unions (`if (result.success) { ... }`) depends on it - without it, `result` is not
 * narrowed in either branch and property access on the non-common fields fails to compile. An
 * explicit predicate sidesteps this: the caller trusts the asserted type rather than deriving it
 * structurally from the property check, which works regardless of `strictNullChecks`.
 */
export function isSuccessfulSocketAuth(result: ISocketAuthResult): result is { success: true; user: User } {
    return result.success;
}

enum UserRole {
    Player = 'player',
    Spectator = 'spectator'
}

interface ILobbyMapping {
    lobbyId: string;
    role: UserRole;

    /** Login state of the user the entry was registered for, so a connection with a different login state can't claim it. */
    isAuthenticated: boolean;
}

export interface IToken {
    accessToken: string;
    refreshToken: string;
    creationDateTime: Date;
    timeToLiveSeconds: number;
}

/**
 * Construction-time switches for the side effects the constructor would otherwise always perform.
 * All default to the production behaviour, so `createAsync()` is unaffected.
 */
export interface IGameServerOptions {

    /**
     * When false, the HTTP server and its socket.io server are built but never bound to the
     * configured port, leaving the caller to bind them when and where it wants to.
     */
    listen?: boolean;

    /**
     * Supplies timers and the clock. Defaults to {@link RealScheduler}. Tests pass an implementation
     * that lets them drive time forward on demand, so recurring work and delayed work stay active
     * and observable rather than having to be switched off.
     */
    scheduler?: IScheduler;

    /**
     * Behavioural switches for the node. Defaults to the values derived from the environment, so
     * production is unaffected. Tests set these explicitly so they exercise a chosen behaviour
     * rather than whichever one the environment happens to select.
     */
    config?: IGameNodeConfig;

    /**
     * The network boundary for outbound calls to external stat sites (SWUStats, SWUBase). Defaults
     * to {@link RealHttpClient}. Tests pass a fake that records requests and returns configurable
     * responses, so the payload-building and response-handling logic in `SwuStatsHandler` /
     * `SwuBaseHandler` still runs for real while the actual network call does not.
     */
    httpClient?: IHttpClient;

    /**
     * The feature flags that exist, for the admin panel's routes and what the client is told. Defaults to
     * production's {@link featureFlagDefinitions}. Tests pass flags of their own to exercise the flag system;
     * a feature flag cache handed to the constructor must have been built with the same ones.
     */
    featureFlagDefinitions?: FeatureFlagDefinitions;
}

// Interface for GC performance entries using the modern 'detail' property
interface GCPerformanceEntry {
    name: string;
    entryType: string;
    startTime: number;
    duration: number;
    detail: {
        kind: number; // 1 = Scavenge (minor GC), other values = Mark-Sweep (major GC)
    };
}

/**
 * How many games one account may start spectating within a window, counted on `POST /api/spectate-game`. Every
 * successful registration counts, including another for a game the account is already spectating. A refresh does not
 * register again (its socket reconnects to the game it is registered for), so it does not count.
 */
const spectatorJoinLimit = {
    windowMs: 10 * 60 * 1000,
    perWindow: 15,
} as const;

/**
 * How many clock hours (UTC) in any 24 one account may spend spectating, the current hour included. An hour counts once
 * the account is sent the game it is watching during it, which `Lobby` does each time the game changes, so watching one
 * game for hours counts as much as moving between games. At the limit the account may not start spectating another game
 * until enough of those hours are 24 hours old.
 *
 * Like {@link spectatorJoinLimit}, it is checked only on `POST /api/spectate-game`, the one way to register as a
 * spectator: a spectator's socket can only reach the game its account registered for. So the game an account is watching
 * goes on at the limit, through a dropped connection, a refresh or a second tab. Checking the socket as well would refuse
 * nothing else: an account registers below the limit, and its hours rise only while it watches, which it does only in
 * the game it registered for.
 */
const spectatingHoursLimit = {
    windowMs: 24 * 60 * 60 * 1000,
    hourMs: 60 * 60 * 1000,
    maxHours: 18,
} as const;

/** The limits that can stop a user spectating, named as the log names them. */
enum SpectatingLimit {
    JoinRate = 'the spectator join limit',
    Hours = 'the spectating hours limit',
}

/** Why a user may not spectate a game yet, and for how long. */
interface ISpectatingRefusal {
    limit: SpectatingLimit;
    waitMs: number;

    /** For the player: what they reached and when they can spectate again. */
    message: string;
}

/** A wait for a player to read: whole minutes, rounded up, given as hours and minutes once it is an hour or more. */
function describeWait(waitMs: number): string {
    const totalMinutes = Math.ceil(waitMs / (60 * 1000));
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    const parts: string[] = [];
    if (hours > 0) {
        parts.push(`${hours} ${hours === 1 ? 'hour' : 'hours'}`);
    }
    if (minutes > 0 || hours === 0) {
        parts.push(`${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`);
    }
    return parts.join(' and ');
}

/** What a connecting socket's handshake asks for in its `lobby` field: the lobby whose link it came by, if any. */
interface IRequestedLobby {
    lobbyId: string | null;
}

/**
 * Reads the `lobby` field of a socket's handshake, which the client sends as `JSON.stringify({ lobbyId })`, the id being
 * a lobby's or null. Null for anything else, a missing field included.
 */
function parseRequestedLobby(value: string | string[] | undefined): IRequestedLobby | null {
    if (typeof value !== 'string') {
        return null;
    }

    let parsed: unknown;
    try {
        parsed = JSON.parse(value);
    } catch {
        return null;
    }

    if (parsed == null || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return null;
    }

    const lobbyId: unknown = (parsed as { lobbyId?: unknown }).lobbyId;
    if (lobbyId == null) {
        return { lobbyId: null };
    }

    return typeof lobbyId === 'string' ? { lobbyId } : null;
}

export class GameServer {
    private static readonly DOCKER_CARD_DATA_PATH = '/app/data';

    /** How often the server-role and server-settings caches re-read their tables. */
    public static readonly ServerCacheRefreshMinutes = 60;

    /** How often the server looks for games nobody is playing any more. */
    private static readonly StaleGameCheckIntervalMs = 30 * 60 * 1000;

    /** How long a game can go without any player activity before its lobby is removed. */
    private static readonly StaleGameInactivityMs = 2 * 60 * 60 * 1000;

    /** How long a player in the queue, or matched into a quick lobby whose game has not started, may lose their connection before being let go. */
    private static readonly MatchmakingDisconnectGraceSeconds = 3;

    public static async createAsync(): Promise<GameServer> {
        let cardDataGetter: CardDataGetter;
        let testGameBuilder: any = null;

        console.log('SETUP: Initiating server start.');
        console.log('SETUP: Retrieving card data.');
        if (process.env.ENVIRONMENT === 'development') {
            testGameBuilder = this.getTestGameBuilder();
            cardDataGetter = testGameBuilder.cardDataGetter;
        } else {
            try {
                cardDataGetter = await LocalFolderCardDataGetter.createAsync(
                    GameServer.DOCKER_CARD_DATA_PATH,
                    false  // isDevelopment - skip validation warnings in production
                );
            } catch (error) {
                logger.error(`SETUP: Failed to load card data from Docker image at ${GameServer.DOCKER_CARD_DATA_PATH}. This indicates a build problem - card data may not have been copied into the image correctly.`, {
                    error: {
                        message: error.message,
                        stack: error.stack
                    }
                });
                throw error; // Re-throw to crash the server - can't run without card data
            }
        }

        // downloads all card data to build deck validator
        const deckValidator = await DeckValidator.createAsync(cardDataGetter);

        console.log('SETUP: Card data downloaded.');

        let cosmeticsService: CosmeticsService | undefined;
        let serverRoleUsersCache: ServerRoleUsersCache | undefined;
        let serverSettingsCache: ServerSettingsCache | undefined;
        let featureFlagsCache: FeatureFlagsCache | undefined;
        let modActionCache: ModActionService | undefined;
        const shouldInitializeDbCaches = process.env.ENVIRONMENT !== 'development' || process.env.USE_LOCAL_DYNAMODB === 'true';
        if (shouldInitializeDbCaches) {
            console.log('SETUP: Initializing caches for server roles and customizations.');
            serverRoleUsersCache = await ServerRoleUsersCache.createAsync(GameServer.ServerCacheRefreshMinutes);
            serverSettingsCache = await ServerSettingsCache.createAsync(GameServer.ServerCacheRefreshMinutes);
            featureFlagsCache = await FeatureFlagsCache.createAsync(GameServer.ServerCacheRefreshMinutes, serverRoleUsersCache, featureFlagDefinitions);
            cosmeticsService = await CosmeticsService.createAsync();
            modActionCache = await ModActionService.createAsync();
            console.log('SETUP: Caches for server roles and customizations initialized.');
        }

        // increase stack trace limit for better error logging
        Error.stackTraceLimit = 50;

        const userFactory = new UserFactory();
        if (process.env.ENVIRONMENT === 'development') {
            console.log('SETUP: Initializing development test users.');
            await userFactory.ensureDevelopmentTestUsersAsync();
            console.log('SETUP: Development test users initialized.');
        }

        return new GameServer(
            cardDataGetter,
            deckValidator,
            serverRoleUsersCache,
            serverSettingsCache,
            featureFlagsCache,
            cosmeticsService,
            modActionCache,
            testGameBuilder,
            {},
            userFactory
        );
    }

    private static getTestGameBuilder() {
        const testDirPath = path.resolve(__dirname, '../../test');
        const gameStateBuilderPath = path.resolve(__dirname, '../../test/helpers/GameStateBuilder.js');

        Contract.assertTrue(fs.existsSync(testDirPath), `Test data directory not found at ${testDirPath}, please build it with 'npm run build-dev'`);
        Contract.assertTrue(fs.existsSync(gameStateBuilderPath), `Test tools file not found at ${gameStateBuilderPath}`);

        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const gameStateBuilderClass = require(gameStateBuilderPath);
        return new gameStateBuilderClass();
    }

    protected readonly lobbies = new Map<string, Lobby>();
    private readonly playerMatchmakingDisconnectedTime = new Map<string, Date>();
    private readonly userLobbyMap = new Map<string, ILobbyMapping>();
    private readonly spectatorJoins: SlidingWindowRateLimiter;
    private readonly spectatingHours: SlidingWindowRateLimiter;
    private readonly dailyActiveUserIds = new Set<string>();
    public swuStatsTokenMapping = new Map<string, IToken>();
    public swuBaseTokenMapping = new Map<string, IToken>();
    private readonly io: IOServer;
    private readonly cardDataGetter: CardDataGetter;
    private readonly deckValidator: DeckValidator;
    private readonly testGameBuilder?: any;
    protected readonly scheduler: IScheduler;
    private readonly taskScope: SchedulerTaskScope;
    protected readonly config: IGameNodeConfig;
    protected readonly httpClient: IHttpClient;
    private readonly queue: QueueHandler;
    private lastCpuUsage: NodeJS.CpuUsage;
    private lastCpuUsageTime: bigint;
    private loopDelayHistogram: ELDHistogram;
    private lastLoopUtilization: EventLoopUtilization;
    private matchmakingRetryTask?: IScheduledTask;
    private matchmakingInProgress = false;

    /** A request arriving during awaited lobby setup needs a fresh pass over all format queues. */
    private matchmakingRequested = false;
    private gcStats = {
        totalDuration: 0,
        scavengeCount: 0,
        scavengeDuration: 0,
        maxScavengeDuration: 0,
        markSweepCount: 0,
        markSweepDuration: 0,
        maxMarkSweepDuration: 0,
        incrementalCount: 0,
        incrementalDuration: 0,
        maxIncrementalDuration: 0,
        weakCallbackCount: 0,
        weakCallbackDuration: 0,
        maxWeakCallbackDuration: 0,
        intervalStartTime: 0
    };

    private readonly userFactory: UserFactory;
    public readonly deckService: DeckService = new DeckService();
    public readonly cosmeticsService?: CosmeticsService;
    public readonly swuStatsHandler: SwuStatsHandler;
    public readonly swuBaseHandler: SwuBaseHandler;
    public readonly swuDbDeckFetcher: SwuDbDeckFetcher;
    public readonly meleeDeckFetcher: MeleeDeckFetcher;
    private readonly discordDispatcher = new DiscordDispatcher();

    public readonly serverRoleUsersCache?: ServerRoleUsersCache;
    public readonly serverSettingsCache?: ServerSettingsCache;
    public readonly featureFlagsCache?: FeatureFlagsCache;
    private readonly featureFlagDefinitions: FeatureFlagDefinitions;
    public readonly modActionService?: ModActionService;
    public readonly playerReportService: PlayerReportService;
    private readonly modActionSubmissionHandler?: ModActionSubmissionHandler;

    /**
     * The HTTP server carrying both the API and the socket.io server. Subclasses may bind it
     * themselves when constructed with `listen: false`.
     */
    protected readonly httpServer: http.Server;

    /**
     * Moderation state lives in the mod action cache; if it is missing we cannot evaluate restrictions
     * at all. Only local development without DynamoDB may run without this service.
     */
    private getModActionService(context: string): ModActionService | null {
        if (!this.modActionService) {
            Contract.assertTrue(
                process.env.ENVIRONMENT === 'development' && process.env.USE_LOCAL_DYNAMODB !== 'true',
                `GameServer (${context}): mod action service unavailable`
            );
            return null;
        }
        return this.modActionService;
    }

    protected constructor(
        cardDataGetter: CardDataGetter,
        deckValidator: DeckValidator,
        serverRoleUsersCache?: ServerRoleUsersCache,
        serverSettingsCache?: ServerSettingsCache,
        featureFlagsCache?: FeatureFlagsCache,
        cosmeticsService?: CosmeticsService,
        modActionCache?: ModActionService,
        testGameBuilder?: any,
        options: IGameServerOptions = {},
        userFactory?: UserFactory
    ) {
        const {
            listen = true,
            scheduler = new RealScheduler(),
            config = buildGameNodeConfigFromEnvironment(),
            httpClient = new RealHttpClient(),
            featureFlagDefinitions: flagDefinitions = featureFlagDefinitions
        } = options;

        const app = express();
        app.use(express.json());
        const server = http.createServer(app);

        this.taskScope = new SchedulerTaskScope(scheduler);
        this.scheduler = this.taskScope;
        this.config = config;
        this.httpClient = httpClient;
        this.queue = new QueueHandler(this.scheduler, config);
        this.spectatorJoins = new SlidingWindowRateLimiter(spectatorJoinLimit.windowMs, this.scheduler);
        this.spectatingHours = new SlidingWindowRateLimiter(spectatingHoursLimit.windowMs, this.scheduler, { periodMs: spectatingHoursLimit.hourMs });
        this.httpServer = server;
        this.cardDataGetter = cardDataGetter;
        this.testGameBuilder = testGameBuilder;
        this.deckValidator = deckValidator;
        this.swuDbDeckFetcher = new SwuDbDeckFetcher();
        this.meleeDeckFetcher = new MeleeDeckFetcher(cardDataGetter);
        this.serverRoleUsersCache = serverRoleUsersCache;
        this.serverSettingsCache = serverSettingsCache;
        this.featureFlagsCache = featureFlagsCache;
        this.featureFlagDefinitions = flagDefinitions;
        this.cosmeticsService = cosmeticsService;
        this.modActionService = modActionCache;
        this.userFactory = userFactory ?? new UserFactory();
        this.modActionSubmissionHandler = modActionCache ? new ModActionSubmissionHandler(modActionCache, this.userFactory) : undefined;
        this.playerReportService = new PlayerReportService(this.userFactory, () => this.modActionService, this.scheduler);

        const corsOptions = {
            origin: env.corsOrigins,
            methods: ['GET', 'POST', 'PUT', 'DELETE'],
            credentials: true, // Allow cookies or authorization headers
        };
        app.use(cors(corsOptions));

        app.use((req, res, next) => {
            const start = process.hrtime.bigint();

            res.on('finish', () => {
                const end = process.hrtime.bigint();
                const durationMs = Number(end - start) / 1e6;

                if (durationMs > 100) {
                    logger.info('[GameServer] API request took more than 100ms', {
                        method: req.method,
                        path: req.originalUrl.split('?')[0],
                        status: res.statusCode,
                        durationMs: Number(durationMs.toFixed(2)),
                        timestamp: new Date().toISOString()
                    });
                }
            });

            next();
        });

        this.setupAppRoutes(app);
        if (process.env.ENVIRONMENT === 'development') {
            this.setupDevAppRoutes(app);
        }
        app.use((err, req, res, _next) => {
            logger.error('GameServer: Error in API route:', err);
            res.status(err.status || 500).json({
                success: false,
                error: err.message || 'Server error.',
            });
        });


        if (listen) {
            server.listen(env.gameNodeSocketIoPort);
            logger.info(`GameServer: listening on port ${env.gameNodeSocketIoPort}`);
        }
        logger.info(`GameServer: Detected ${cpus().length} logical CPU cores.`);

        // check if NEXTAUTH variable is set
        requireEnvVars(
            ['INTRASERVICE_SECRET', 'PROFILE_CAPTURE_SECRET', 'AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY',
                'DISCORD_BUG_REPORT_WEBHOOK_URL', 'DISCORD_ERROR_REPORT_WEBHOOK_URL', 'DISCORD_PLAYER_REPORT_WEBHOOK_URL',
                'DISCORD_ROLE_ASSIGNMENT_WEBHOOK_URL'],
            'GameServer',
            ['NEXTAUTH_SECRET']
        );

        // TOKEN CLEANUP
        this.scheduler.setInterval(
            () => this.cleanupInvalidTokens(),
            3600000, // 1 hour
            { message: 'GameServer: error during token cleanup' }
        );

        // report how the account cache is doing, to judge its sizing
        this.scheduler.setInterval(
            () => logger.info('GameServer: user cache stats', this.userFactory.cache.consumeStats()),
            3600000, // 1 hour
            { message: 'GameServer: error logging user cache stats' }
        );

        // STALE GAME CLEANUP
        this.scheduler.setInterval(
            () => this.removeStaleGames(),
            GameServer.StaleGameCheckIntervalMs,
            { message: 'GameServer: error during stale game cleanup' }
        );

        // Setup socket server
        this.io = new IOServer(server, {
            perMessageDeflate: {
                zlibDeflateOptions: {
                    level: zlibConstants.Z_BEST_SPEED
                }
            },
            path: '/ws',
            cors: {
                origin: env.corsOrigins,
                methods: ['GET', 'POST']
            }
        });

        // Setup Socket.IO middleware for Next-auth token verification
        this.io.use((socket, next) => this.runSocketAuthMiddlewareAsync(socket, next));
        // Currently for IOSockets we can use DefaultEventsMap but later we can customize these.
        this.io.on('connection', (socket: IOSocket<DefaultEventsMap, DefaultEventsMap, DefaultEventsMap, SocketData>) =>
            this.handleSocketConnectionAsync(socket));

        this.swuStatsHandler = new SwuStatsHandler(this.userFactory, httpClient);
        this.swuBaseHandler = new SwuBaseHandler(this.userFactory, httpClient);

        // set up queue heartbeat once a second
        this.scheduler.setInterval(
            () => this.queue.sendHeartbeat(),
            500,
            { message: 'GameServer: error sending queue heartbeat' }
        );

        // delete expired player report data once a week
        this.playerReportService.scheduleRetentionCleanup();

        if (this.config.metricsLoggingEnabled) {
            // initialize cpu usage and event loop stats
            this.lastCpuUsage = process.cpuUsage();
            this.lastCpuUsageTime = process.hrtime.bigint();
            this.loopDelayHistogram = monitorEventLoopDelay({ resolution: 10 });
            this.loopDelayHistogram.enable();
            this.lastLoopUtilization = performance.eventLoopUtilization();

            // initialize GC monitoring
            this.setupGCMonitoring();

            // log initial memory state on startup
            this.logHeapStats();

            // set up periodic memory, cpu and event loop monitoring for every 30 seconds
            this.scheduler.setInterval(() => {
                this.logHeapStats();
                this.logCpuUsage();
                this.logEventLoopStats();
                this.logPlayerStats();
                this.logGCStats();
            }, 30000, { message: 'GameServer: error logging periodic server metrics' });

            // emit daily active user count and reset every 24 hours
            this.scheduler.setInterval(
                () => this.logAndResetDailyActiveUsers(),
                86_400_000, // 24 hours
                { message: 'GameServer: error logging daily active users' }
            );
        }
    }

    private setupAppRoutes(app: express.Application) {
        app.get('/api/get-unimplemented', (req, res, next) => {
            try {
                return res.json(this.deckValidator.getUnimplementedCards());
            } catch (err) {
                logger.error('GameServer (get-unimplemented) Server error: ', err);
                next(err);
            }
        });

        app.post('/api/spectate-game', this.buildAuthMiddleware('spectate-game'), (req, res, next) => {
            try {
                const { gameId } = req.body;
                const user = req.user as User;
                const lobby = this.lobbies.get(gameId);

                // track daily active user (req.user is set by auth middleware)
                if (req.user?.hasClientProvidedId()) {
                    logger.verbose(`GameServer (spectate-game): Tracking daily active user ${req.user.getId()}`, { userId: req.user.getId() });
                    this.dailyActiveUserIds.add(req.user.getId());
                }

                if (!this.config.allowAnonymousSpectators && user.isAnonymousUser()) {
                    logger.error(`GameServer (spectate-game): Anonymous user ${user.getId()} is attempting to spectate a game.`);
                    return res.status(401).json({
                        success: false,
                        message: 'Authentication required to spectate game.'
                    });
                }

                // checked before anything below changes the user's state, so a refused request changes nothing
                const refusal = this.spectatingRefusal(user);
                if (refusal) {
                    logger.warn(`GameServer (spectate-game): User ${user.getId()} refused, over ${refusal.limit}`, { userId: user.getId() });
                    res.set('Retry-After', String(Math.ceil(refusal.waitMs / 1000)));
                    return res.status(429).json({ success: false, message: refusal.message });
                }

                // if they are in a game already we give them 403 forbidden
                if (!this.canUserJoinNewLobby(user)) {
                    logger.error(`GameServer (spectate-game): User ${user.getId()} attempted to spectate a game while playing a game`);
                    return res.status(403).json({
                        success: false,
                        message: 'User is already in a game'
                    });
                }
                if (!lobby || !lobby.hasStartedGame() || !lobby.spectationAllowed) {
                    logger.error(`GameServer (spectate-game): User ${user.getId()} attempted to spectate a game that does not exist or does not allow spectators`);
                    return res.status(404).json({
                        success: false,
                        message: 'Game not found or does not allow spectators'
                    });
                }
                if (!lobby.isOpenToNewSpectators) {
                    logger.info(`GameServer (spectate-game): User ${user.getId()} refused, the game in lobby ${lobby.id} has ended`, { userId: user.getId(), lobbyId: lobby.id });
                    return res.status(404).json({
                        success: false,
                        message: 'This game has ended'
                    });
                }

                // Register this user as a spectator for the game
                this.setUserLobbyMapping(user, lobby.id, UserRole.Spectator);
                this.spectatorJoins.record(user.getId());
                return res.status(200).json({ success: true });
            } catch (err) {
                logger.error('GameServer (spectate-game) Server error: ', err);
                next(err);
            }
        });

        // *** Start of User Object calls ***

        // Establishes the account for a signed-in session that does not have one yet. Safe to call again:
        // an existing account is simply returned.
        app.post('/api/create-user', async (req, res, next) => {
            try {
                const token = getSessionToken(req);
                if (!token) {
                    return res.status(401).json({ success: false, message: 'Authentication required' });
                }

                let user: AuthenticatedUser;
                try {
                    user = await this.userFactory.createUserFromTokenAsync(token);
                } catch (error) {
                    const code = signInRefusalCode(error);
                    if (code) {
                        logger.info(`GameServer (create-user): valid session refused (${code})`);
                        return res.status(401).json({ success: false, message: 'Authentication failed', code });
                    }
                    logger.error('GameServer (create-user): could not establish the account from the session', { error: { message: error.message, stack: error.stack } });
                    return res.status(401).json({ success: false, message: 'Authentication failed' });
                }

                return res.status(200).json({ success: true, user: { id: user.getId(), username: user.getUsername() } });
            } catch (err) {
                logger.error('GameServer (create-user) Server error:', err);
                next(err);
            }
        });

        app.post('/api/get-user', this.buildAuthMiddleware('get-user'), async (req, res, next) => {
            try {
                const user = req.user as User;

                // get-user is the call the client makes when it syncs a session, so this is where a sign-in is recorded
                if (user.isAuthenticatedUser()) {
                    try {
                        await this.userFactory.recordLoginAsync(user.getId());
                    } catch (error) {
                        logger.error('GameServer (get-user): could not record login', { error: { message: error.message, stack: error.stack }, userId: user.getId() });
                    }
                }

                // Start with legacy values (backwards compatibility)
                let moderation = user.getModeration();
                let needsUsernameChange = user.needsUsernameChange();
                let reportingDisabled: IReportingDisabledState | null = null;
                let usernameChangesBlocked: IUsernameChangesBlockedState | null = null;

                const modActionService = this.getModActionService('get-user');
                if (user.isAuthenticatedUser() && modActionService) {
                    const userId = user.getId();
                    const activeActions = modActionService.getActiveActionsForPlayer(userId);

                    const reportingDisabledActionId = modActionService.getActiveReportingDisabledActionId(userId);
                    if (reportingDisabledActionId) {
                        reportingDisabled = {
                            hasSeen: user.reportingDisabledSeenActionId() === reportingDisabledActionId,
                        };
                    }

                    const usernameChangesBlockedActionId = modActionService.getActiveUsernameChangesBlockedActionId(userId);
                    if (usernameChangesBlockedActionId) {
                        usernameChangesBlocked = {
                            hasSeen: user.usernameChangesBlockedSeenActionId() === usernameChangesBlockedActionId,
                        };
                    }

                    if (activeActions) {
                        if (activeActions.some((action) => action.actionType === ModActionType.Rename)) {
                            needsUsernameChange = true;
                        }

                        // Only derive mute from cache if no legacy moderation exists
                        if (!moderation) {
                            const muteEntry = activeActions.find((action) => action.actionType === ModActionType.Mute);

                            if (muteEntry) {
                                // Pending mute — activate it (sets startedAt + expiresAt)
                                if (!muteEntry.startedAt) {
                                    const activated = await modActionService.activatePendingMuteAsync(userId);
                                    moderation = this.buildModerationFromCacheEntry(activated, false);
                                } else if (muteEntry.expiresAt) {
                                    // Already active — just build the moderation object
                                    moderation = this.buildModerationFromCacheEntry(muteEntry, true);
                                }
                            }
                        }
                    }
                }

                return res.status(200).json({ success: true, user: {
                    id: user.getId(),
                    username: user.getUsername(),
                    showWelcomeMessage: user.getShowWelcomeMessage(),
                    undoPopupSeenDate: user.getUndoPopupSeenDate(),
                    timerPopupSeenDate: user.getTimerPopupSeenDate(),
                    preferences: user.getPreferences(),
                    activeCosmetics: this.cosmeticsService
                        ? this.cosmeticsService.resolveActiveCosmetics(user.getPreferences()?.cosmetics)
                        : CosmeticsService.resolveDefaultCosmetics(user.getPreferences()?.cosmetics),
                    usernameChangesBlocked,
                    reportingDisabled,
                    needsUsernameChange,
                    moderation,
                    featureFlags: this.getClientFeatureFlags(user)
                } });
            } catch (err) {
                logger.error('GameServer (get-user) Server error:', err);
                next(err);
            }
        });

        app.get('/api/user/:userId/swustatsLink', this.buildAuthMiddleware('swustatsLink'), async (req, res, next) => {
            const user = req.user as User;
            try {
                if (user.isAnonymousUser()) {
                    logger.error(`GameServer (swustatsLink): Anonymous user ${user.getId()} is attempting to retrieve swustatsLink`);
                    return res.status(401).json({
                        success: false,
                        message: 'Authentication required to retrieve swustatsLink'
                    });
                }
                const linked = await this.swuStatsHandler.getAccessTokenAsync(user.getId(), this);
                res.status(200).json({ linked: !!linked });
            } catch (err) {
                logger.error('GameServer (swustatsLink) Server Error: ', err);
                next(err);
            }
        });

        app.get('/api/user/:userId/swustats/decks', this.buildAuthMiddleware('swustatsDecks'), async (req, res, next) => {
            const user = req.user as User;
            try {
                if (user.isAnonymousUser()) {
                    logger.error(`GameServer (swustatsDecks): Anonymous user ${user.getId()} is attempting to retrieve swustats decks`);
                    return res.status(401).json({
                        success: false,
                        message: 'Authentication required to retrieve swustats decks'
                    });
                }

                // Get query parameters
                const limit = parseInt(req.query.limit as string) || 100;
                const offset = parseInt(req.query.offset as string) || 0;

                const decksData = await this.swuStatsHandler.fetchUserDecksAsync(user.getId(), this, {
                    limit,
                    offset
                });

                // Transform SWU Stats decks to our format
                const transformedDecks = decksData.decks.map((deck) => ({
                    id: deck.id,
                    name: deck.name || 'Untitled Deck',
                    description: deck.description || '',
                    isFavorite: deck.is_favorite,
                    createdAt: deck.created_at,
                    updatedAt: deck.updated_at,
                    deckLink: `https://swustats.net/TCGEngine/Decks/Deck.php?gameName=${deck.id}`,
                }));

                // Sort favorites to the top, then by name
                transformedDecks.sort((a, b) => {
                    if (a.isFavorite && !b.isFavorite) {
                        return -1;
                    }
                    if (!a.isFavorite && b.isFavorite) {
                        return 1;
                    }
                    const nameA = a.name || '';
                    const nameB = b.name || '';
                    return nameA < nameB ? -1 : nameA > nameB ? 1 : 0;
                });

                return res.status(200).json({
                    success: true,
                    decks: transformedDecks,
                    pagination: decksData.pagination,
                });
            } catch (err) {
                logger.error('GameServer (swustatsDecks) Server Error: ', err);
                next(err);
            }
        });

        app.get('/api/user/:userId/swubaseLink', this.buildAuthMiddleware('swubaseLink'), async (req, res, next) => {
            const user = req.user as User;
            try {
                if (user.isAnonymousUser()) {
                    logger.error(`GameServer (swubaseLink): Anonymous user ${user.getId()} is attempting to retrieve swubaseLink`);
                    return res.status(401).json({
                        success: false,
                        message: 'Authentication required to retrieve swubaseLink'
                    });
                }
                const linked = await this.swuBaseHandler.getAccessTokenAsync(user.getId(), this);
                res.status(200).json({ linked: !!linked });
            } catch (err) {
                logger.error('GameServer (swubaseLink) Server Error: ', err);
                next(err);
            }
        });

        app.post('/api/toggle-welcome-message', this.buildAuthMiddleware(), async (req, res, next) => {
            try {
                const user = req.user as User;
                // Check if user is authenticated (not an anonymous user)
                if (user.isAnonymousUser()) {
                    logger.error(`GameServer (toogle-welcome-message): Anonymous user ${user.getId()} is attempting to retrieve toggle-welcome-message`);
                    return res.status(401).json({
                        success: false,
                        message: 'Authentication required to retrieve toggle-welcome-message info'
                    });
                }
                const result = await this.userFactory.setWelcomeMessageStatus(user.getId());
                return res.status(200).json({
                    succeess: result,
                });
            } catch (err) {
                logger.error('GameServer (toggle-welcome-message) Server Error: ', err);
                next(err);
            }
        });

        app.put('/api/user/:userId/undo-popup-seen', this.buildAuthMiddleware(), async (req, res, next) => {
            try {
                const user = req.user as User;
                // Check if user is authenticated (not an anonymous user)
                if (user.isAnonymousUser()) {
                    logger.error(`GameServer (undo-popup-seen): Anonymous user ${user.getId()} is attempting to retrieve undo-popup-seen info`);
                    return res.status(401).json({
                        success: false,
                        message: 'Authentication required to retrieve undo-popup-seen info'
                    });
                }
                const result = await this.userFactory.setUndoPopupSeenStatus(user.getId());
                return res.status(200).json({
                    success: result,
                });
            } catch (err) {
                logger.error('GameServer (undo-popup-seen) Server Error: ', err);
                next(err);
            }
        });

        app.put('/api/user/:userId/timer-popup-seen', this.buildAuthMiddleware(), async (req, res, next) => {
            try {
                const user = req.user as User;
                // Check if user is authenticated (not an anonymous user)
                if (user.isAnonymousUser()) {
                    logger.error(`GameServer (timer-popup-seen): Anonymous user ${user.getId()} is attempting to retrieve timer-popup-seen info`);
                    return res.status(401).json({
                        success: false,
                        message: 'Authentication required to retrieve timer-popup-seen info'
                    });
                }
                const result = await this.userFactory.setTimerPopupSeenStatus(user.getId());
                return res.status(200).json({
                    success: result,
                });
            } catch (err) {
                logger.error('GameServer (timer-popup-seen) Server Error: ', err);
                next(err);
            }
        });

        app.post('/api/get-change-username-info', this.buildAuthMiddleware(), async (req, res, next) => {
            try {
                const user = req.user as User;
                // Check if user is authenticated (not an anonymous user)
                if (user.isAnonymousUser()) {
                    logger.error(`GameServer (change-username): Anonymous user ${user.getId()} is attempting to retrieve canchangeUsername info`);
                    return res.status(401).json({
                        success: false,
                        message: 'Authentication required to retrieve canchangeUsername info'
                    });
                }
                const result = await this.userFactory.canChangeUsernameAsync(user.getId(), {
                    hasActiveForcedRename: !!this.modActionService?.playerActiveRename(user.getId()),
                    usernameChangesBlocked: this.modActionService?.isUsernameChangesBlocked(user.getId()) ?? false,
                });
                return res.status(200).json({
                    success: true,
                    result: result,
                });
            } catch (err) {
                logger.error('GameServer (get-change-username-info) Server Error: ', err);
                next(err);
            }
        });

        app.post('/api/change-username', this.buildAuthMiddleware(), async (req, res, next) => {
            try {
                const { newUsername } = req.body;
                const user = req.user as User;

                // Check if user is authenticated (not an anonymous user)
                if (user.isAnonymousUser()) {
                    logger.error(`GameServer (change-username): Anonymous user ${user.getId()} is attempting to change username`);
                    return res.status(401).json({
                        success: false,
                        message: 'Authentication required to change username'
                    });
                }

                // Validate the new username
                if (!newUsername || typeof newUsername !== 'string') {
                    logger.error(`GameServer (change-username): User ${user.getId()} submitted a invalid username ${newUsername}`);
                    return res.status(400).json({
                        success: false,
                        message: 'Username invalid'
                    });
                }

                const formatError = validateUsernameFormat(newUsername);
                if (formatError) {
                    logger.warn(`GameServer (change-username): User ${user.getId()} submitted a username that fails the format rules: ${newUsername}`);
                    return res.status(400).json({
                        success: false,
                        message: formatError
                    });
                }

                // Check for profanity
                if (userOrLobbyNameContainsProfanity(newUsername)) {
                    logger.warn(`GameServer (change-username): User ${user.getId()} attempted to use a username containing profanity: ${newUsername}`);
                    return res.status(400).json({
                        success: false,
                        message: 'Username contains inappropriate words'
                    });
                }

                // Call the changeUsername method
                const modActionService = this.getModActionService('change-username');
                const activeRename = modActionService?.playerActiveRename(user.getId()) ?? null;
                const result = await this.userFactory.changeUsernameAsync(user.getId(), newUsername, {
                    source: activeRename ? UsernameChangeSource.ForcedRename : UsernameChangeSource.UserInitiated,
                    relatedModActionId: activeRename?.modActionId,
                    usernameChangesBlocked: modActionService?.isUsernameChangesBlocked(user.getId()) ?? false,
                });
                if (result.success) {
                    await modActionService?.onRenameCompleted(user.getId());
                    return res.status(200).json({
                        succeess: true,
                        message: 'Username successfully changed',
                        username: result.username
                    });
                }
                return res.status(403).json({
                    succeess: result.success,
                    message: result.message,
                });
            } catch (err) {
                logger.error('GameServer (change-username) Server Error: ', err);
                next(err);
            }
        });

        app.post('/api/set-moderation-seen', this.buildAuthMiddleware(), async (req, res, next) => {
            try {
                const user = req.user as User;

                // Check if user is authenticated (not an anonymous user)
                if (user.isAnonymousUser()) {
                    logger.error(`GameServer (set-moderation-seen): Anonymous user ${user.getId()} attempted to set moderation seen`, { userId: user.getId() });
                    return res.status(403).json({
                        success: false,
                        message: 'Authentication required to set moderation seen'
                    });
                }

                const result = await this.userFactory.setModerationSeenAsync(user.getId());

                return res.status(200).json({
                    success: result,
                    message: 'Moderation status updated'
                });
            } catch (err) {
                logger.error('GameServer (set-moderation-seen) Server Error: ', err);
                next(err);
            }
        });

        app.post('/api/set-username-changes-blocked-seen', this.buildAuthMiddleware(), async (req, res, next) => {
            try {
                const user = req.user as User;

                if (user.isAnonymousUser()) {
                    logger.error(`GameServer (set-username-changes-blocked-seen): Anonymous user ${user.getId()} attempted to set username-changes-blocked seen`, { userId: user.getId() });
                    return res.status(403).json({
                        success: false,
                        message: 'Authentication required'
                    });
                }

                const modActionService = this.getModActionService('set-username-changes-blocked-seen');
                if (!modActionService) {
                    return res.status(503).json({ success: false, message: 'Mod action service unavailable' });
                }

                const modActionId = modActionService.getActiveUsernameChangesBlockedActionId(user.getId());
                if (!modActionId) {
                    return res.status(200).json({
                        success: true,
                        message: 'No active username-changes-blocked restriction to acknowledge'
                    });
                }

                await this.userFactory.setUsernameChangesBlockedSeenAsync(user.getId(), modActionId);

                return res.status(200).json({
                    success: true,
                    message: 'Username-changes-blocked seen status updated'
                });
            } catch (err) {
                logger.error('GameServer (set-username-changes-blocked-seen) Server Error: ', err);
                next(err);
            }
        });

        app.post('/api/set-reporting-disabled-seen', this.buildAuthMiddleware(), async (req, res, next) => {
            try {
                const user = req.user as User;

                if (user.isAnonymousUser()) {
                    logger.error(`GameServer (set-reporting-disabled-seen): Anonymous user ${user.getId()} attempted to set reporting-disabled seen`, { userId: user.getId() });
                    return res.status(403).json({
                        success: false,
                        message: 'Authentication required'
                    });
                }

                const modActionService = this.getModActionService('set-reporting-disabled-seen');
                if (!modActionService) {
                    return res.status(503).json({ success: false, message: 'Mod action service unavailable' });
                }

                const modActionId = modActionService.getActiveReportingDisabledActionId(user.getId());
                if (!modActionId) {
                    return res.status(200).json({
                        success: true,
                        message: 'No active reporting-disabled restriction to acknowledge'
                    });
                }

                await this.userFactory.setReportingDisabledSeenAsync(user.getId(), modActionId);

                return res.status(200).json({
                    success: true,
                    message: 'Reporting-disabled seen status updated'
                });
            } catch (err) {
                logger.error('GameServer (set-reporting-disabled-seen) Server Error: ', err);
                next(err);
            }
        });

        // SWUSTATS
        // This endpoint is called by the FE server, which forwards the user's session token. The account is the one
        // that token belongs to, and the shared secret additionally shows the call came from the FE server.
        app.post('/api/link-swustats', this.buildAuthMiddleware('link-swustats'), async (req, res, next) => {
            try {
                const { swuStatsToken, internalApiKey } = req.body;
                if (process.env.ENVIRONMENT === 'development' && !process.env.INTRASERVICE_SECRET) {
                    throw new Error('Environment variable INTRASERVICE_SECRET not set');
                }
                if (internalApiKey !== process.env.INTRASERVICE_SECRET) {
                    return res.status(403).json({
                        success: false,
                        message: 'Forbidden'
                    });
                }
                const user = req.user as User;
                if (user.isAnonymousUser()) {
                    return res.status(401).json({ success: false, message: 'Authentication required' });
                }
                const userId = user.getId();
                // We test the refresh token if it correctly returns a new access token.
                const newRefreshToken = await this.swuStatsHandler.refreshTokensAsync(swuStatsToken.refreshToken);
                await this.userFactory.addRefreshTokenAsync(userId, newRefreshToken.refreshToken, RefreshTokenSource.SWUStats);
                // add token mapping
                this.swuStatsTokenMapping.set(userId, newRefreshToken);
                return res.status(200).json({
                    success: true,
                    message: 'SWUStats linked successfully'
                });
            } catch (err) {
                logger.error('GameServer (link-swustats) Server error:', err);
                next(err);
            }
        });

        app.post('/api/unlink-swustats', this.buildAuthMiddleware(), async (req, res, next) => {
            try {
                const user = req.user as User;
                if (user.isAnonymousUser()) {
                    logger.error(`GameServer (unlink-swustats): Anonymous user ${user.getId()} attempted to change swustats setting in dynamodb`);
                    return res.status(403).json({
                        success: false,
                        message: 'Error attempting to unlink swu-stats'
                    });
                }
                await this.userFactory.unlinkRefreshTokenAsync(user.getId(), RefreshTokenSource.SWUStats);
                this.swuStatsTokenMapping.delete(user.getId());
                return res.status(200).json({
                    success: true,
                    message: 'SWUStats unlinked successfully'
                });
            } catch (err) {
                logger.error('GameServer (unlink-swustats) Server error:', err);
                next(err);
            }
        });

        // SWUBASE
        // This endpoint is called by the FE server, which forwards the user's session token. The account is the one
        // that token belongs to, and the shared secret additionally shows the call came from the FE server.
        app.post('/api/link-swubase', this.buildAuthMiddleware('link-swubase'), async (req, res, next) => {
            try {
                const { linkToken, expectedUserId, internalApiKey } = req.body;
                if (process.env.ENVIRONMENT === 'development' && !process.env.INTRASERVICE_SECRET) {
                    throw new Error('Environment variable INTRASERVICE_SECRET not set');
                }
                if (internalApiKey !== process.env.INTRASERVICE_SECRET) {
                    return res.status(403).json({
                        success: false,
                        message: 'Forbidden'
                    });
                }
                const user = req.user as User;
                if (user.isAnonymousUser()) {
                    return res.status(401).json({ success: false, message: 'Authentication required' });
                }
                const userId = user.getId();
                // The id comes from the callback URL, so this only catches a mismatch with the signed-in account;
                // it does not show where the link was started.
                if (expectedUserId !== userId) {
                    return res.status(403).json({ success: false, message: 'Forbidden' });
                }
                // We test the refresh token if it correctly returns a new access token.
                const newRefreshToken = await this.swuBaseHandler.linkAccountAsync(linkToken, userId);
                await this.userFactory.addRefreshTokenAsync(userId, newRefreshToken.refreshToken, RefreshTokenSource.SWUBase);
                // add token mapping
                this.swuBaseTokenMapping.set(userId, newRefreshToken);
                return res.status(200).json({
                    success: true,
                    message: 'SWUBase linked successfully'
                });
            } catch (err) {
                logger.error('GameServer (link-swubase) Server error:', err);
                next(err);
            }
        });

        app.post('/api/unlink-swubase', this.buildAuthMiddleware(), async (req, res, next) => {
            try {
                const user = req.user as User;
                if (user.isAnonymousUser()) {
                    logger.error(`GameServer (unlink-swubase): Anonymous user ${user.getId()} attempted to change swubase setting in dynamodb`);
                    return res.status(403).json({
                        success: false,
                        message: 'Error attempting to unlink swu-base'
                    });
                }
                await this.swuBaseHandler.unlinkAccountAsync(user.getId());
                await this.userFactory.unlinkRefreshTokenAsync(user.getId(), RefreshTokenSource.SWUBase);
                this.swuBaseTokenMapping.delete(user.getId());
                return res.status(200).json({
                    success: true,
                    message: 'SWUBase unlinked successfully'
                });
            } catch (err) {
                logger.error('GameServer (unlink-swubase) Server error:', err);
                next(err);
            }
        });

        app.put('/api/user/preferences', this.buildAuthMiddleware('PUT-preferences'), async (req, res, next) => {
            try {
                const { preferences } = req.body;
                const user = req.user as User;
                if (user.isAnonymousUser()) {
                    return res.status(401).json({
                        success: false,
                        message: 'Error attempting to save preferences'
                    });
                }
                await this.userFactory.updateUserPreferencesAsync(user.getId(), preferences);
                return res.status(200).json({
                    success: true,
                    message: 'Preferences saved successfully',
                });
            } catch (err) {
                logger.error('GameServer (PUT-preferences) Server error:', err);
                next(err);
            }
        });
        // *** End of User Object calls ***

        // PROFILING
        app.post('/api/run-profile', async (req, res, next) => {
            try {
                // Validate Authorization header
                if (env.PROFILE_CAPTURE_SECRET) {
                    const authHeader = req.headers.authorization;

                    if (!authHeader || !authHeader.startsWith('api-key ')) {
                        logger.warn('[GameServer] Profile capture attempt without valid Authorization header');
                        return res.status(401).json({
                            success: false,
                            message: 'Unauthorized - Missing or invalid Authorization header'
                        });
                    }

                    const apiKey = authHeader.substring(8); // Remove 'api-key ' prefix
                    if (apiKey !== env.PROFILE_CAPTURE_SECRET) {
                        logger.warn('[GameServer] Unauthorized profile capture attempt with invalid API key');
                        return res.status(403).json({
                            success: false,
                            message: 'Forbidden'
                        });
                    }
                } else {
                    logger.warn('[GameServer] Profile capture attempt with missing PROFILE_CAPTURE_SECRET set on server!');
                    return res.status(401).json({
                        success: false,
                        message: 'Unauthorized - Missing PROFILE_CAPTURE_SECRET'
                    });
                }

                const { type, durationSeconds, forceStop } = req.body;

                // Handle force stop request
                const shouldForceStop = forceStop === true || forceStop === 'true' || forceStop === 1;
                if (shouldForceStop) {
                    const result = await this.stopAllActiveProfiles();
                    if (result.stopped) {
                        return res.json({
                            success: true,
                            message: 'All active profiling force stopped and uploaded'
                        });
                    }

                    return res.status(400).json({
                        success: false,
                        message: `No active ${type.toUpperCase()} profiling session to stop`
                    });
                }

                // Validate type parameter
                if (!type || (type !== 'cpu' && type !== 'heap')) {
                    return res.status(400).json({
                        success: false,
                        message: 'Invalid type parameter. Must be "cpu" or "heap"'
                    });
                }

                // Parse and validate duration parameter between 1 second and 10 minutes
                if (!durationSeconds) {
                    return res.status(400).json({
                        success: false,
                        message: 'durationSeconds parameter is required'
                    });
                }

                const profileDurationSeconds = parseInt(durationSeconds as string);
                if (profileDurationSeconds <= 0) {
                    return res.status(400).json({
                        success: false,
                        message: 'Invalid durationSeconds parameter. Must be greater than 0 seconds'
                    });
                }

                // Start the appropriate profiling type using existing methods
                if (type === 'cpu') {
                    await this.startCpuProfilingDump(profileDurationSeconds);
                } else {
                    await this.startAllocProfilingDump(profileDurationSeconds);
                }

                return res.json({
                    success: true,
                    type,
                    duration: profileDurationSeconds,
                    message: `${type.toUpperCase()} profiling started. Will automatically stop and upload in ${profileDurationSeconds} seconds.`
                });
            } catch (err) {
                logger.error('GameServer (run-profile) Server error:', err);
                next(err);
            }
        });

        // user DECKS
        app.post('/api/get-decks', this.buildAuthMiddleware('get-decks'), async (req, res, next) => {
            try {
                const user = req.user as User;
                if (user.isAnonymousUser()) {
                    logger.error(`GameServer (get-decks): Authentication error for anonymous user ${user.getId()}`);
                    return res.status(403).json({
                        success: false,
                        message: 'Server error'
                    });
                }
                // we retrieve the decks for the FE
                try {
                    const usersDecks = await this.deckService.getUserDecksAsync(user.getId());
                    return res.status(200).json(usersDecks);
                } catch (err) {
                    logger.error(`GameServer (get-decks): Error in getting a users ${user.getId()} decks: `, err);
                    next(err);
                }
            } catch (err) {
                logger.error('GameServer (get-decks) Server error: ', err);
                next(err);
            }
        });

        app.put('/api/get-deck/:deckId/rename', this.buildAuthMiddleware('rename-deck'), async (req, res, next) => {
            try {
                const user = req.user as User;
                const { deckId } = req.params;

                if (user.isAnonymousUser()) {
                    logger.error(`GameServer (rename-deck): Authentication error for anonymous user ${user.getId()}`);
                    return res.status(403).json({
                        message: 'Server error'
                    });
                }

                const newName = DeckNameSchema.safeParse(req.body?.newName);
                if (!newName.success) {
                    return res.status(400).json({ message: 'The new name must be a string' });
                }

                try {
                    const renameResponse = await this.deckService.updateDeckNameAsync(user.getId(), deckId, newName.data);
                    if (renameResponse) {
                        return res.status(200).json({});
                    }
                    return res.status(500).json({ message: 'Server error when renameing deck' });
                } catch (err) {
                    logger.error(`GameServer (rename-deck): Error in getting a users ${user.getId()} decks: `, err);
                    next(err);
                }
            } catch (err) {
                logger.error('GameServer (rename-deck) Server error: ', err);
                next(err);
            }
        });

        // Add this to the setupAppRoutes method in GameServer.ts
        app.post('/api/get-deck/:deckId', this.buildAuthMiddleware(), async (req, res, next) => {
            try {
                const { deckId } = req.params;
                const user = req.user;

                if (!user || user.isAnonymousUser()) {
                    logger.error(`GameServer (get-deck/:deckId): Authentication error for user ${user} with id ${user.getId()}`);
                    return res.status(401).json({
                        success: false,
                        message: 'Authentication error'
                    });
                }

                if (!deckId) {
                    logger.error(`GameServer (get-deck/:deckId): User ${user.getId()} attempted to get deck with invalid deckId: ${deckId}`);
                    return res.status(400).json({
                        success: false,
                        message: 'Server error'
                    });
                }

                // Get the deck using the flexible lookup method
                const deck = await this.deckService.getDeckByIdAsync(user.getId(), deckId);
                if (!deck) {
                    logger.error(`GameServer (get-deck/:deckId): User ${user.getId()} attempted to get deck that does not exist: ${deckId}`);
                    return res.status(404).json({
                        success: false,
                        message: 'Server error'
                    });
                }
                const processedDeck = await this.deckService.convertOpponentStatsForFeAsync(deck, this.cardDataGetter);
                // Clean up the response data - remove internal DB fields
                const cleanDeck = {
                    id: processedDeck.id,
                    userId: processedDeck.userId,
                    deck: processedDeck.deck,
                    stats: processedDeck.stats
                };
                return res.status(200).json({
                    success: true,
                    deck: cleanDeck
                });
            } catch (err) {
                logger.error('GameServer (get-deck/:deckId) Server error: ', err);
                next(err);
            }
        });

        app.post('/api/save-deck', this.buildAuthMiddleware(), async (req, res, next) => {
            try {
                const { deck, swudbLink } = req.body;
                const user = req.user as User;
                if (user.isAnonymousUser()) {
                    logger.error(`GameServer (save-deck): A anonymous user ${user.getId()} attempted to save deck`);
                    return res.status(401).json({
                        success: false,
                        message: 'Authentication error'
                    });
                }

                let requestedDeck: unknown;
                if (typeof swudbLink === 'string' && swudbLink.trim().length > 0) {
                    let resolved;
                    try {
                        resolved = await this.fetchDeckLinkAsync(swudbLink);
                    } catch (err) {
                        if (err instanceof DeckFetchError) {
                            return res.status(err.status).json({ success: false, error: err.message });
                        }
                        logger.error('GameServer (save-deck): unexpected error resolving deck link', err);
                        return res.status(500).json({ success: false, error: 'Failed to resolve deck link' });
                    }
                    requestedDeck = {
                        leader: { id: resolved.leader?.id ?? '' },
                        ...(resolved.secondleader?.id ? { secondLeader: { id: resolved.secondleader.id } } : {}),
                        base: { id: resolved.base?.id ?? '' },
                        name: resolved.metadata?.name || 'Untitled Deck',
                        deckLink: swudbLink,
                        deckLinkID: resolved.deckID ?? '',
                        source: DeckLinkResolver.getDeckSource(swudbLink) === DeckSource.Melee ? 'Melee' : 'SWUDB',
                    };
                } else if (deck) {
                    // the client sends a whole deck entity; only the inner deck is taken from it
                    requestedDeck = deck.deck;
                } else {
                    return res.status(400).json({ success: false, error: 'No deck or swudbLink provided' });
                }

                const parsedDeck = SaveDeckRequestSchema.safeParse(requestedDeck);
                if (!parsedDeck.success) {
                    return res.status(400).json({ success: false, error: 'Invalid deck' });
                }

                // we save the deck
                const newDeck = await this.deckService.saveDeckAsync(parsedDeck.data, user);
                return res.status(200).json({
                    success: true,
                    message: 'Deck saved successfully',
                    deck: newDeck
                });
            } catch (err) {
                logger.error('GameServer (save-deck) Server error: ', err);
                next(err);
            }
        });

        app.put('/api/deck/:deckId/favorite', this.buildAuthMiddleware(), async (req, res, next) => {
            try {
                const { deckId } = req.params;
                const { isFavorite } = req.body;
                const user = req.user as User;
                if (user.isAnonymousUser()) {
                    logger.error(`GameServer (deck/:deckId/favorite): A anonymous user ${user.getId()} attempted to favorite a deck ${deckId}`);
                    return res.status(401).json({
                        success: false,
                        message: 'Authentication error'
                    });
                }

                if (isFavorite === undefined) {
                    logger.error(`GameServer (deck/:deckId/favorite): A User ${user.getId()} attempted to favorite a deck ${deckId} without isFavorite param`);
                    return res.status(400).json({
                        success: false,
                        message: 'Server error'
                    });
                }
                const updatedDeck = await this.deckService.toggleDeckFavoriteAsync(user.getId(), deckId, isFavorite);
                return res.status(200).json({
                    success: true,
                    message: `Deck ${isFavorite ? 'added to' : 'removed from'} favorites successfully`,
                    deck: updatedDeck
                });
            } catch (err) {
                logger.error('GameServer (deck/:deckId/favorite) Server error: ', err);
                next(err);
            }
        });

        app.post('/api/delete-decks', this.buildAuthMiddleware(), async (req, res, next) => {
            try {
                const { deckIds } = req.body;
                const user = req.user as User;

                if (!user || user.isAnonymousUser()) {
                    logger.error(`GameServer (delete-decks): A anonymous user ${user.getId()} attempted to delete decks ${deckIds}`);
                    return res.status(401).json({
                        success: false,
                        message: 'Authentication error'
                    });
                }

                if (!deckIds || !Array.isArray(deckIds) || deckIds.length === 0) {
                    logger.error(`GameServer (delete-decks): Error in delete-decks received empty array of deck ids ${deckIds} from user ${user.getId()}`);
                    return res.status(400).json({
                        success: false,
                        message: 'Server error'
                    });
                }

                // Delete the decks
                const removedDeckLinks: string[] = [];
                for (const deckId of deckIds) {
                    const deletedDeckLink = await this.deckService.deleteDeckAsync(user.getId(), deckId);
                    removedDeckLinks.push(deletedDeckLink);
                }
                return res.status(200).json({
                    success: true,
                    message: `Successfully deleted ${deckIds.length} decks`,
                    removedDeckLinks
                });
            } catch (err) {
                logger.error('GameServer (delete-decks) Server error :', err);
                next(err);
            }
        });

        // Resolves backend-supported deck-share URLs into a full decklist payload.
        // Used by the FE to preview decks before submitting them to other
        // endpoints (create-lobby, enter-queue, save-deck) and to re-render
        // saved decks on the deck view page.
        app.post('/api/resolve-deck-link', this.buildAuthMiddleware('resolve-deck-link'), async (req, res, next) => {
            try {
                const { deckLink } = req.body;
                if (typeof deckLink !== 'string' || deckLink.trim().length === 0) {
                    return res.status(400).json({ success: false, error: 'Missing deckLink' });
                }
                if (!DeckLinkResolver.isSupportedDeckLink(deckLink)) {
                    return res.status(400).json({ success: false, error: DeckLinkResolver.unsupportedLinkMessage });
                }

                try {
                    const resolvedDeck = await this.fetchDeckLinkAsync(deckLink);
                    return res.status(200).json({ success: true, deck: resolvedDeck });
                } catch (err) {
                    if (err instanceof DeckFetchError) {
                        return res.status(err.status).json({ success: false, error: err.message });
                    }
                    throw err;
                }
            } catch (err) {
                logger.error('GameServer (resolve-deck-link) Server error :', err);
                next(err);
            }
        });

        // Lobby-scoped deck change. Mirrors the `changeDeck` socket message
        // but accepts an optional `swudbLink` for server-side deck resolution.
        // The caller must be a Player currently in `:lobbyId`.
        app.post('/api/lobby/:lobbyId/change-deck', this.buildAuthMiddleware('lobby-change-deck'), async (req, res, next) => {
            try {
                const { lobbyId } = req.params;
                const { deck, swudbLink } = req.body;
                const user = req.user as User;

                const mapping = this.userLobbyMap.get(user.getId());
                if (!mapping || mapping.lobbyId !== lobbyId || mapping.role !== UserRole.Player || this.isAnonymousUserClaimingAuthenticatedId(user)) {
                    return res.status(403).json({
                        success: false,
                        error: 'Not a player in this lobby',
                        errorCode: 'NotLobbyMember',
                    });
                }

                const lobby = this.lobbies.get(lobbyId);
                if (!lobby) {
                    return res.status(404).json({ success: false, error: 'Lobby not found' });
                }

                const resolvedDeck = await this.resolveDeckInputAsync({ deck, swudbLink }, res);
                if (!resolvedDeck) {
                    return;
                }

                try {
                    const importDeckErrors = lobby.changeDeckForUser(user.getId(), resolvedDeck);
                    lobby.sendLobbyState();
                    return res.status(200).json({ success: true, importDeckErrors });
                } catch (err) {
                    const message = err instanceof Error ? err.message : 'Failed to change deck';
                    return res.status(400).json({ success: false, error: message });
                }
            } catch (err) {
                logger.error('GameServer (lobby-change-deck) Server error :', err);
                next(err);
            }
        });

        app.get('/api/ongoing-games', (_, res, next) => {
            try {
                return res.json(this.getOngoingGamesData());
            } catch (err) {
                logger.error('GameServer (ongoing-games) Server Error: ', err);
                next(err);
            }
        });

        app.post('/api/create-lobby', this.buildAuthMiddleware(), async (req, res, next) => {
            try {
                if (!this.areGamesEnabled()) {
                    return this.sendGamesDisabledResponse(res);
                }

                const { deck, swudbLink, format, isPrivate, gamesToWinMode, lobbyName, cardPool } = req.body;
                const user = req.user;

                // track daily active user (req.user is set by auth middleware)
                if (req.user?.hasClientProvidedId()) {
                    logger.verbose(`GameServer (create-lobby): Tracking daily active user ${req.user.getId()}`, { userId: req.user.getId() });
                    this.dailyActiveUserIds.add(req.user.getId());
                }

                if (typeof lobbyName !== 'string') {
                    logger.warn(`GameServer (create-lobby): User ${user.getId()} sent a lobby name that is not a string`);
                    return res.status(400).json({ success: false, message: 'Invalid lobby name' });
                }

                // Check for profanity
                if (userOrLobbyNameContainsProfanity(lobbyName)) {
                    logger.warn(`GameServer (create-lobby): User ${user.getId()} attempted to use a lobby name containing profanity: ${lobbyName}`);
                    return res.status(400).json({
                        success: false,
                        message: 'Lobby name contains inappropriate words'
                    });
                }

                // Check for length
                if (lobbyName.length > 100) {
                    logger.warn(`GameServer (create-lobby): User ${user.getId()} attempted to use a lobby name that is too long: ${lobbyName}`);
                    return res.status(400).json({
                        success: false,
                        message: 'Lobby name is too long, max 100 characters'
                    });
                }

                // Check if the user is already in a lobby
                if (!this.canUserJoinNewLobby(user)) {
                    // TODO shouldn't return 403
                    logger.error(`GameServer (create-lobby): Error in create-lobby User ${user.getId()} attempted to create a different lobby while already being in a lobby`);
                    return res.status(403).json({
                        success: false,
                        message: 'User is already in a lobby'
                    });
                }

                if (!EnumHelpers.isEnumValue(format, SwuGameFormat)) {
                    logger.error(`GameServer (create-lobby): Invalid game format parameter ${format}`);
                    return res.status(400).json({ success: false, message: `Invalid game format '${format}'` });
                }

                if (!EnumHelpers.isEnumValue(cardPool, CardPool)) {
                    logger.error(`GameServer (create-lobby): Invalid card pool parameter ${cardPool}`);
                    return res.status(400).json({ success: false, message: `Invalid card pool '${cardPool}'` });
                }

                if (!EnumHelpers.isEnumValue(gamesToWinMode, GamesToWinMode)) {
                    logger.warn(`GameServer (create-lobby): Invalid games to win mode parameter ${gamesToWinMode}`);
                    return res.status(400).json({ success: false, message: `Invalid games to win mode '${gamesToWinMode}'` });
                }

                if (!isLobbyFormatKey({ format, cardPool, gamesToWinMode })) {
                    logger.warn(`GameServer (create-lobby): User ${user.getId()} asked for a lobby that cannot be created: ${format} / ${cardPool} / ${gamesToWinMode}`);
                    return res.status(400).json({ success: false, message: 'A lobby cannot be created for that format, card pool and best-of mode' });
                }

                // Check Bo3 access restrictions for anonymous users
                const bo3AccessError = this.validateBo3Access(user, gamesToWinMode, isPrivate, 'create a public best of three lobby');
                if (bo3AccessError) {
                    logger.info(`GameServer (create-lobby): Anonymous user ${user.getId()} blocked from creating public Bo3 lobby`);
                    return res.status(400).json({ success: false, message: bo3AccessError });
                }

                const resolvedDeck = await this.resolveDeckInputAsync({ deck, swudbLink }, res);
                if (!resolvedDeck) {
                    return;
                }

                await this.processDeckValidation(resolvedDeck, true, { format, cardPool }, res, () => {
                    // createLobby's `deck` parameter is mistyped as `Deck` but receives the raw
                    // decklist at runtime; cast preserves the pre-existing behavior.
                    this.createLobby(lobbyName, user, resolvedDeck as any, format, gamesToWinMode, isPrivate, cardPool);
                    res.status(200).json({ success: true });
                });
            } catch (err) {
                logger.error('GameServer (create-lobby) Server error:', err);
                next(err);
            }
        });

        app.get('/api/available-lobbies', (_, res, next) => {
            try {
                const availableLobbies = Array.from(this.lobbiesWithOpenSeat().entries()).map(([id, lobby]) => {
                    const lobbyState = lobby.getLobbyState();
                    const lobbyOwnerUser = lobby.users.find((user) => user.id === lobbyState.lobbyOwnerId);

                    return {
                        id,
                        name: lobby.name,
                        format: lobby.format,
                        cardPool: lobby.cardPool,
                        gamesToWinMode: lobby.gamesToWinMode,
                        host: lobbyOwnerUser?.deck ? {
                            leader: lobbyOwnerUser.deck.leader,
                            secondLeader: lobbyOwnerUser.deck.secondLeader,
                            base: lobbyOwnerUser.deck.base
                        } : null
                    };
                });
                return res.json(availableLobbies);
            } catch (err) {
                logger.error('GameServer (available-lobbies) Server error: ', err);
                next(err);
            }
        });

        app.post('/api/join-lobby', this.buildAuthMiddleware(), (req, res, next) => {
            try {
                if (!this.areGamesEnabled()) {
                    return this.sendGamesDisabledResponse(res);
                }

                const { lobbyId } = req.body;
                const user = req.user;

                // track daily active user (req.user is set by auth middleware)
                if (req.user?.hasClientProvidedId()) {
                    logger.verbose(`GameServer (join-lobby): Tracking daily active user ${req.user.getId()}`, { userId: req.user.getId() });
                    this.dailyActiveUserIds.add(req.user.getId());
                }

                if (!this.canUserJoinNewLobby(user)) {
                    logger.error(`GameServer (join-lobby): Error in join-lobby User ${user.getId()} attempted to join a different lobby while already being in a lobby`);
                    return res.status(403).json({
                        success: false,
                        message: 'User is already in a lobby'
                    });
                }
                const lobby = this.lobbies.get(lobbyId);
                if (!lobby) {
                    logger.error(`GameServer (join-lobby): Error in join-lobby User ${user.getId()} attempted to join a lobby that doesn't exist`);
                    return res.status(404).json({ success: false, message: 'Lobby not found' });
                }

                // a private lobby is joined by its link, so to this route it is not there
                if (lobby.isPrivate) {
                    logger.warn(`GameServer (join-lobby): User ${user.getId()} asked to join private lobby ${lobby.id} through join-lobby`, { userId: user.getId(), lobbyId: lobby.id });
                    return res.status(404).json({ success: false, message: 'Lobby not found' });
                }

                if (lobby.isFilled()) {
                    return res.status(400).json({ success: false, message: 'Lobby is full' });
                }

                if (!lobby.isOpenToJoinRequests) {
                    return res.status(400).json({ success: false, message: 'Lobby is not open to join' });
                }

                // Check Bo3 access restrictions for anonymous users
                const bo3AccessError = this.validateBo3Access(user, lobby.gamesToWinMode, lobby.isPrivate, 'join a public best of three lobby');
                if (bo3AccessError) {
                    logger.info(`GameServer (join-lobby): Anonymous user ${user.getId()} blocked from joining public Bo3 lobby ${lobbyId}`);
                    return res.status(400).json({ success: false, message: bo3AccessError });
                }

                // Add the user to the lobby
                this.setUserLobbyMapping(user, lobby.id, UserRole.Player);
                return res.status(200).json({ success: true });
            } catch (err) {
                logger.error('GameServer (join-lobby) Server error:', err);
                next(err);
            }
        });

        app.post('/api/enter-queue', this.buildAuthMiddleware(), async (req, res, next) => {
            try {
                if (!this.areGamesEnabled()) {
                    return this.sendGamesDisabledResponse(res);
                }

                const { format, cardPool, gamesToWinMode, deck, swudbLink, matchmakingCompetitivenessPreference = MatchmakingCompetitivenessPreference.NoPreference } = req.body;
                const user = req.user;

                // track daily active user (req.user is set by auth middleware)
                if (req.user?.hasClientProvidedId()) {
                    logger.verbose(`GameServer (enter-queue): Tracking daily active user ${req.user.getId()}`, { userId: req.user.getId() });
                    this.dailyActiveUserIds.add(req.user.getId());
                }

                // check if user is already in a lobby
                if (!this.canUserJoinNewLobby(user)) {
                    logger.error(`GameServer (enter-queue): Error in enter-queue User ${user.getId()} attempted to join queue while being in a lobby`);
                    return res.status(403).json({
                        success: false,
                        message: 'User is already in a lobby'
                    });
                }

                if (!EnumHelpers.isEnumValue(format, SwuGameFormat)) {
                    logger.error(`GameServer (enter-queue): Invalid game format parameter ${format}`);
                    return res.status(400).json({ success: false, message: `Invalid game format '${format}'` });
                }

                if (!EnumHelpers.isEnumValue(cardPool, CardPool)) {
                    logger.error(`GameServer (enter-queue): Invalid card pool parameter ${cardPool}`);
                    return res.status(400).json({ success: false, message: `Invalid card pool '${cardPool}'` });
                }

                if (!isQueueFormatKey({ format, cardPool, gamesToWinMode })) {
                    logger.warn(`GameServer (enter-queue): User ${user.getId()} asked for a queue that does not exist: ${format} / ${cardPool} / ${gamesToWinMode}`);
                    return res.status(400).json({ success: false, message: 'There is no matchmaking queue for that format, card pool and best-of mode' });
                }

                if (!EnumHelpers.isEnumValue(matchmakingCompetitivenessPreference, MatchmakingCompetitivenessPreference)) {
                    logger.error(`GameServer (enter-queue): Invalid matchmaking competitiveness preference parameter ${matchmakingCompetitivenessPreference}`);
                    return res.status(400).json({ success: false, message: `Invalid matchmaking competitiveness preference '${matchmakingCompetitivenessPreference}'` });
                }

                // Check Bo3 access restrictions for anonymous users (queue is always public)
                const bo3AccessError = this.validateBo3Access(user, gamesToWinMode, false, 'queue for a best of three match');
                if (bo3AccessError) {
                    logger.info(`GameServer (enter-queue): Anonymous user ${user.getId()} blocked from entering Bo3 queue`);
                    return res.status(400).json({ success: false, message: bo3AccessError });
                }

                const resolvedDeck = await this.resolveDeckInputAsync({ deck, swudbLink }, res);
                if (!resolvedDeck) {
                    return;
                }

                await this.processDeckValidation(resolvedDeck, false, { format, cardPool }, res, () => {
                    this.enterQueue(format, cardPool, gamesToWinMode, user, resolvedDeck, matchmakingCompetitivenessPreference);
                    res.status(200).json({ success: true });
                });
            } catch (err) {
                logger.error('GameServer (enter-queue) Server error: ', err);
                next(err);
            }
        });

        app.get('/api/health', (_, res, next) => {
            try {
                return res.status(200).json({ success: true });
            } catch (err) {
                logger.error('GameServer: Error in health:', err);
                next(err);
            }
        });

        app.get('/api/all-leaders', (_, res, next) => {
            try {
                return res.json(this.cardDataGetter.getLeaderCards());
            } catch (err) {
                logger.error('GameServer (all-leaders) Server error: ', err);
                next(err);
            }
        });

        // Cosmetics API endpoints
        app.get('/api/cosmetics', this.buildAuthMiddleware('get-cosmetics'), (req, res, next) => {
            try {
                let cosmetics = CosmeticsService.defaultCosmetics;
                if (this.cosmeticsService) {
                    const fetchedCosmetics = this.cosmeticsService.getCosmetics();

                    if (fetchedCosmetics && fetchedCosmetics.length > 0) {
                        cosmetics = fetchedCosmetics;
                    }
                }

                const isContributor = checkServerRoleUserPrivileges(req.path, req.user.getId(), ServerRole.Contributor, this.serverRoleUsersCache).success;
                return res.status(200).json({
                    success: true,
                    cosmetics,
                    count: cosmetics.length,
                    isContributor
                });
            } catch (error) {
                logger.error('GameServer (cosmetics) Server error:', error);
                next(error);
            }
        });

        app.post('/api/cosmetics', this.buildAuthMiddleware('post-cosmetics', ServerRole.Moderator), async (req, res, next) => {
            try {
                if (!this.cosmeticsService) {
                    return res.status(503).json({ success: false, message: 'Cosmetics service unavailable' });
                }
                const requested = req.body?.cosmetic;
                if (!this.canManageCosmeticType(req.path, req.user.getId(), requested?.type)) {
                    return res.status(403).json({ success: false, message: 'Admin privileges are required to upload this cosmetic type' });
                }

                // only the fields of a cosmetic are taken from the request; the type checked above is the one parsed here
                const parsed = CosmeticCreateRequestSchema.safeParse(requested);
                if (!parsed.success) {
                    return res.status(400).json({ success: false, message: 'Invalid cosmetic' });
                }

                const cosmetic: ICosmeticEntity = parsed.data;
                if (!CosmeticsService.isUploadedImagePath(cosmetic.type, cosmetic.id, cosmetic.path)) {
                    return res.status(400).json({ success: false, message: 'Cosmetic path must be its uploaded image' });
                }

                try {
                    await this.cosmeticsService.createCosmeticAsync(cosmetic);
                } catch (error) {
                    if (error instanceof CosmeticAlreadyExistsError) {
                        return res.status(409).json({ success: false, message: 'A cosmetic with this id already exists' });
                    }
                    throw error;
                }

                return res.status(201).json({
                    success: true,
                    message: 'Cosmetic saved successfully',
                    cosmetic
                });
            } catch (error) {
                logger.error('GameServer (save-cosmetic) Server error:', error);
                next(error);
            }
        });

        app.delete('/api/cosmetics/:cosmeticId', this.buildAuthMiddleware('delete-cosmetics-by-id', ServerRole.Moderator), async (req, res, next) => {
            try {
                if (!this.cosmeticsService) {
                    return res.status(503).json({ success: false, message: 'Cosmetics service unavailable' });
                }
                const { cosmeticId } = req.params;

                const cosmetic = this.cosmeticsService.getCosmetics().find((entry) => entry.id === cosmeticId);
                if (!cosmetic) {
                    return res.status(404).json({ success: false, message: 'Cosmetic not found' });
                }

                if (!this.canManageCosmeticType(req.path, req.user.getId(), cosmetic.type)) {
                    return res.status(403).json({ success: false, message: 'Admin privileges are required to delete this cosmetic type' });
                }

                await this.cosmeticsService.deleteCosmeticAsync(cosmeticId);
                return res.status(200).json({
                    success: true,
                    message: 'Cosmetic deleted successfully'
                });
            } catch (error) {
                logger.error('GameServer (delete-cosmetic) Server error:', error);
                next(error);
            }
        });

        // Admin user check endpoint
        app.get('/api/user-is-admin', this.buildAuthMiddleware('user-is-admin'), (req, res, next) => {
            try {
                return res.json(checkServerRoleUserPrivileges(req.path, req.user.getId(), ServerRole.Admin, this.serverRoleUsersCache));
            } catch (error) {
                logger.error('GameServer (user-is-admin) Server error:', error);
                next(error);
            }
        });

        // Dev user check endpoint
        app.get('/api/user-is-developer', this.buildAuthMiddleware('user-is-developer'), (req, res, next) => {
            try {
                return res.json(checkServerRoleUserPrivileges(req.path, req.user.getId(), ServerRole.Developer, this.serverRoleUsersCache));
            } catch (error) {
                logger.error('GameServer (user-is-developer) Server error:', error);
                next(error);
            }
        });

        // Mod user check endpoint
        app.get('/api/user-is-moderator', this.buildAuthMiddleware('user-is-moderator'), (req, res, next) => {
            try {
                return res.json(checkServerRoleUserPrivileges(req.path, req.user.getId(), ServerRole.Moderator, this.serverRoleUsersCache));
            } catch (error) {
                logger.error('GameServer (user-is-moderator) Server error:', error);
                next(error);
            }
        });
        // MOD ACTIONS
        app.post('/api/mod/find-user', this.buildAuthMiddleware('mod-find-user', ServerRole.Moderator), async (req, res, next) => {
            try {
                const parseResult = FindUserSchema.safeParse(req.body);
                if (!parseResult.success) {
                    return res.status(400).json({
                        success: false,
                        message: 'Invalid request',
                        errors: parseResult.error.format()
                    });
                }

                const { searchQuery } = parseResult.data;
                const profiles = await this.userFactory.findUserProfilesAsync(searchQuery);

                if (profiles.length === 0) {
                    return res.status(404).json({
                        success: false,
                        message: 'Player not found'
                    });
                }

                const modActionService = this.getModActionService('mod-find-user');
                const players = profiles.map((profile) => ({
                    id: profile.id,
                    username: profile.username,
                    createdAt: profile.createdAt,
                    lastLogin: profile.lastLogin,
                    isMuted: modActionService?.isPlayerMuted(profile.id) ?? false,
                    activeRename: modActionService?.playerActiveRename(profile.id) ?? null,
                    activeReportingDisabledId: modActionService?.getActiveReportingDisabledActionId(profile.id) ?? null,
                    activeUsernameChangesBlockedId: modActionService?.getActiveUsernameChangesBlockedActionId(profile.id) ?? null,
                }));

                // If single match, include mod actions directly
                let modActions = [];
                let usernameChanges = [];
                if (players.length === 1) {
                    [modActions, usernameChanges] = await Promise.all([
                        this.userFactory.getModActionHistoryAsync(players[0].id),
                        this.userFactory.getUsernameChangeHistoryAsync(players[0].id),
                    ]);
                }

                return res.status(200).json({
                    success: true,
                    players,
                    modActions,
                    usernameChanges,
                });
            } catch (err) {
                logger.error('GameServer (mod-find-user) Server error:', err);
                next(err);
            }
        });

        app.post('/api/mod/submit-action', this.buildAuthMiddleware('mod-submit-action', ServerRole.Moderator), async (req, res, next) => {
            try {
                const parseResult = ModActionSubmitSchema.safeParse(req.body);
                if (!parseResult.success) {
                    return res.status(400).json({
                        success: false,
                        message: 'Invalid request',
                        errors: parseResult.error.format()
                    });
                }

                const { playerId, actionType, durationDays, note, newUsername, reportId } = parseResult.data;
                const moderatorId = req.user.getId();
                const moderatorUsername = req.user.getUsername();

                if (!this.getModActionService('mod-submit-action') || !this.modActionSubmissionHandler) {
                    return res.status(503).json({ success: false, message: 'Mod action service unavailable' });
                }

                // An action issued from a report ticket may only target one of that report's two players, while it is open
                const reportError = reportId ? await this.playerReportService.getActionTargetErrorAsync(reportId, playerId) : null;
                if (reportError) {
                    const { status, message } = GameServer.reportActionTargetErrors[reportError];
                    return res.status(status).json({ success: false, message });
                }

                const modActionResult = await this.modActionSubmissionHandler.submitAsync({
                    playerId,
                    actionType,
                    moderatorId,
                    moderatorUsername,
                    note,
                    durationDays: durationDays ?? undefined,
                    newUsername,
                    reportId,
                });

                return res.status(200).json({
                    success: modActionResult.success,
                    message: modActionResult.message,
                });
            } catch (err) {
                logger.error('GameServer (mod-submit-action) Server error:', err);
                next(err);
            }
        });

        app.post('/api/mod/cancel-action', this.buildAuthMiddleware('mod-cancel-action', ServerRole.Moderator), async (req, res, next) => {
            try {
                const parseResult = ModActionCancelSchema.safeParse(req.body);
                if (!parseResult.success) {
                    return res.status(400).json({
                        success: false,
                        message: 'Invalid request',
                        errors: parseResult.error.format()
                    });
                }

                const { modActionId, playerId } = parseResult.data;
                const cancelledById = req.user.getId();
                const cancelledByUsername = req.user.getUsername();

                const modActionService = this.getModActionService('mod-cancel-action');
                if (!modActionService) {
                    return res.status(503).json({ success: false, message: 'Mod action service unavailable' });
                }

                // Write-through to cache
                await modActionService.onActionCancelled(playerId, modActionId, cancelledById, cancelledByUsername);

                return res.status(200).json({
                    success: true,
                    message: 'Mod action cancelled successfully',
                });
            } catch (err) {
                logger.error('GameServer (mod-cancel-action) Server error:', err);
                next(err);
            }
        });

        // PLAYER REPORTS
        app.get('/api/mod/reports', this.buildAuthMiddleware('mod-reports-list', ServerRole.Moderator), async (req, res, next) => {
            try {
                const parseResult = PlayerReportListQuerySchema.safeParse(req.query);
                if (!parseResult.success) {
                    return res.status(400).json({ success: false, message: 'Invalid request', errors: parseResult.error.format() });
                }

                // Without strictNullChecks zod types every field as optional; the schema guarantees them
                const page = await this.playerReportService.listReportsAsync(parseResult.data as IPlayerReportListQuery);
                return res.status(200).json({ success: true, ...page });
            } catch (err) {
                if (err instanceof InvalidReportCursorError) {
                    return res.status(400).json({ success: false, message: err.message });
                }
                logger.error('GameServer (mod-reports-list) Server error:', err);
                next(err);
            }
        });

        // Registered before /:reportId, which would otherwise match it
        app.get('/api/mod/reports/open-count', this.buildAuthMiddleware('mod-reports-open-count', ServerRole.Moderator), async (req, res, next) => {
            try {
                const openCount = await this.playerReportService.getOpenReportCountAsync();
                return res.status(200).json({ success: true, openCount });
            } catch (err) {
                logger.error('GameServer (mod-reports-open-count) Server error:', err);
                next(err);
            }
        });

        app.get('/api/mod/reports/:reportId', this.buildAuthMiddleware('mod-reports-get', ServerRole.Moderator), async (req, res, next) => {
            try {
                const parseResult = PlayerReportIdParamsSchema.safeParse(req.params);
                if (!parseResult.success) {
                    return res.status(400).json({ success: false, message: 'Invalid request', errors: parseResult.error.format() });
                }

                const detail = await this.playerReportService.getReportDetailAsync(parseResult.data.reportId);
                if (!detail) {
                    return res.status(404).json({ success: false, message: 'Report not found' });
                }
                return res.status(200).json({ success: true, ...detail });
            } catch (err) {
                logger.error('GameServer (mod-reports-get) Server error:', err);
                next(err);
            }
        });

        // Sets the report's status: closed with an outcome, or open again
        app.put('/api/mod/reports/:reportId', this.buildAuthMiddleware('mod-reports-update', ServerRole.Moderator), async (req, res, next) => {
            try {
                const paramsResult = PlayerReportIdParamsSchema.safeParse(req.params);
                const bodyResult = PlayerReportUpdateSchema.safeParse(req.body);
                if (!paramsResult.success || !bodyResult.success) {
                    const errors = paramsResult.success ? bodyResult.error.format() : paramsResult.error.format();
                    return res.status(400).json({ success: false, message: 'Invalid request', errors });
                }

                const update = bodyResult.data as PlayerReportStatusUpdate;
                const result = await this.playerReportService.updateStatusAsync(paramsResult.data.reportId, update, this.getModerator(req.user));
                return this.sendPlayerReportUpdateResult(res, result);
            } catch (err) {
                logger.error('GameServer (mod-reports-update) Server error:', err);
                next(err);
            }
        });

        // Other accounts with the player's username. Asked for when a moderator hovers a player on a ticket rather
        // than with the ticket, since it reads one profile and one mod action history per account found
        app.get('/api/mod/players/:playerId/same-username', this.buildAuthMiddleware('mod-player-same-username', ServerRole.Moderator), async (req, res, next) => {
            try {
                const parseResult = ModPlayerIdParamsSchema.safeParse(req.params);
                if (!parseResult.success) {
                    return res.status(400).json({ success: false, message: 'Invalid request', errors: parseResult.error.format() });
                }

                const sameUsername = await this.playerReportService.getSameUsernameAccountsAsync(parseResult.data.playerId);
                return res.status(200).json({ success: true, ...sameUsername });
            } catch (err) {
                logger.error('GameServer (mod-player-same-username) Server error:', err);
                next(err);
            }
        });

        // Public: the client polls this to decide whether to show the maintenance UI. Served from
        // the in-memory cache, so it is cheap enough to poll on an interval from every open page.
        app.get('/api/server-settings', (_, res, next) => {
            try {
                return res.json(this.getPublicServerSettings());
            } catch (err) {
                logger.error('GameServer (server-settings) Server error:', err);
                next(err);
            }
        });

        app.post('/api/mod/server-settings', this.buildAuthMiddleware('mod-server-settings', ServerRole.Admin), async (req, res, next) => {
            try {
                const parseResult = ServerSettingsUpdateSchema.safeParse(req.body);
                if (!parseResult.success) {
                    return res.status(400).json({
                        success: false,
                        message: 'Invalid request',
                        errors: parseResult.error.format()
                    });
                }

                if (!this.serverSettingsCache) {
                    return res.status(503).json({
                        success: false,
                        message: 'Server settings are unavailable because there is no database connection'
                    });
                }

                const updated = await this.serverSettingsCache.updateSettingsAsync(parseResult.data, req.user.getUsername());
                logger.info('GameServer: server settings updated by moderator', {
                    updatedBy: req.user.getUsername(),
                    gamesEnabled: updated.gamesEnabled
                });

                return res.status(200).json({ success: true, settings: this.getPublicServerSettings() });
            } catch (err) {
                logger.error('GameServer (mod-server-settings) Server error:', err);
                next(err);
            }
        });

        app.get('/api/mod/server-roles', this.buildAuthMiddleware('mod-server-roles', ServerRole.Admin), async (req, res, next) => {
            try {
                if (!this.serverRoleUsersCache) {
                    return res.status(503).json({
                        success: false,
                        message: 'Server roles are unavailable because there is no database connection'
                    });
                }

                const stored = await this.serverRoleUsersCache.getStoredRoleUsersAsync();
                return res.status(200).json(await this.buildServerRolesResponseAsync(stored));
            } catch (err) {
                logger.error('GameServer (mod-server-roles) Server error:', err);
                next(err);
            }
        });

        app.post('/api/mod/server-roles', this.buildAuthMiddleware('mod-server-roles-change', ServerRole.Admin), async (req, res, next) => {
            try {
                const parseResult = ServerRoleChangeSchema.safeParse(req.body);
                if (!parseResult.success) {
                    return res.status(400).json({
                        success: false,
                        message: 'Invalid request',
                        errors: parseResult.error.format()
                    });
                }

                if (!this.serverRoleUsersCache) {
                    return res.status(503).json({
                        success: false,
                        message: 'Server roles are unavailable because there is no database connection'
                    });
                }

                const { userId, role, granted } = parseResult.data;

                // admins are changed only by hand in the database, so one admin account cannot take over or lock out the others
                if (role === ServerRole.Admin) {
                    return res.status(403).json({ success: false, message: 'The admin role cannot be changed here' });
                }

                // a role can be removed from a user with no account, such as one deleted since it was granted
                const username = (await this.userFactory.getUsernamesAsync([userId])).get(userId);
                if (username === undefined && granted) {
                    return res.status(404).json({ success: false, message: 'Player not found' });
                }
                const userLabel = username ?? userId;

                let result: { lists: IServerRoleUsersListsEntity; changed: boolean };
                try {
                    result = await this.serverRoleUsersCache.setUserRoleAsync(userId, role, granted, userLabel, req.user.getId());
                } catch (error) {
                    if (error instanceof NotStoredAdminError) {
                        logger.warn(`GameServer: ${req.user.getUsername()} tried to change a server role after losing the admin role`, { userId: req.user.getId() });
                        return res.status(403).json({ success: false, message: error.message });
                    }
                    if (error.name === 'ConditionalCheckFailedException') {
                        return res.status(409).json({ success: false, message: 'The roles were changed by someone else at the same time. Reload them and try again.' });
                    }
                    throw error;
                }

                if (result.changed) {
                    logger.info(`GameServer: ${req.user.getUsername()} ${granted ? 'granted' : 'removed'} the ${role} role ${granted ? 'to' : 'from'} ${userLabel}`, {
                        changedBy: req.user.getId(),
                        userId,
                        role,
                        granted
                    });

                    // not awaited: the change is already stored, so a Discord outage must not fail the request
                    this.discordDispatcher.formatAndSendServerRoleChangeAsync({
                        user: { id: userId, username: userLabel },
                        role,
                        granted,
                        changedBy: { id: req.user.getId(), username: req.user.getUsername() }
                    }).catch((error) => {
                        logger.error('GameServer: failed to send a server role change to Discord', {
                            error: { message: error.message, stack: error.stack },
                            changedBy: req.user.getId(),
                            userId,
                            role,
                            granted
                        });
                    });
                }

                return res.status(200).json(await this.buildServerRolesResponseAsync(result.lists));
            } catch (err) {
                logger.error('GameServer (mod-server-roles-change) Server error:', err);
                next(err);
            }
        });

        app.get('/api/mod/feature-flags', this.buildAuthMiddleware('mod-feature-flags-list', ServerRole.Admin), async (req, res, next) => {
            try {
                if (!this.featureFlagsCache) {
                    return this.sendFeatureFlagsUnavailableResponse(res);
                }

                return res.status(200).json({ success: true, flags: await this.withFeatureFlagUsersAsync(this.featureFlagsCache.getAllStates()) });
            } catch (err) {
                logger.error('GameServer (mod-feature-flags-list) Server error:', err);
                next(err);
            }
        });

        app.post('/api/mod/feature-flags/:flag', this.buildAuthMiddleware('mod-feature-flags-update', ServerRole.Admin), async (req, res, next) => {
            try {
                const flag = req.params.flag;
                if (!isDefinedFeatureFlag(flag, this.featureFlagDefinitions)) {
                    return res.status(404).json({ success: false, message: `Unknown feature flag '${flag}'` });
                }

                const parseResult = FeatureFlagUpdateSchema.safeParse(req.body);
                if (!parseResult.success) {
                    return res.status(400).json({
                        success: false,
                        message: 'Invalid request',
                        errors: parseResult.error.format()
                    });
                }

                if (!this.featureFlagsCache) {
                    return this.sendFeatureFlagsUnavailableResponse(res);
                }

                const updated = await this.featureFlagsCache.updateFlagAsync(flag, parseResult.data, req.user.getUsername());
                logger.info('GameServer: feature flag updated by admin', {
                    updatedBy: req.user.getUsername(),
                    flag,
                    enabled: updated.enabled,
                    roles: updated.roles,
                    userCount: updated.userIds.length
                });

                const [flagWithUsers] = await this.withFeatureFlagUsersAsync([updated]);
                return res.status(200).json({ success: true, flag: flagWithUsers });
            } catch (err) {
                logger.error('GameServer (mod-feature-flags-update) Server error:', err);
                next(err);
            }
        });
    }

    /**
     * Whether new games may currently be created, joined or requeued.
     *
     * Falls back to enabled when there is no settings cache, which is the case on a local dev box
     * running without DynamoDB - otherwise every dev environment would sit in maintenance mode.
     */
    private areGamesEnabled(): boolean {
        return this.serverSettingsCache?.isGamesEnabled() ?? true;
    }

    private getMaintenanceMessage(): string {
        return this.serverSettingsCache?.getMaintenanceMessage() || 'Karabast is currently under maintenance. Be back soon!';
    }

    /**
     * Whether a feature flag is on for this user.
     *
     * Every flag is on when there is no feature flag cache, which is the case on a local dev box running
     * without DynamoDB, so that local development can reach everything that is behind a flag.
     */
    private isFeatureEnabledFor(flag: FeatureFlagName, user: User): boolean {
        return this.featureFlagsCache?.isEnabledFor(flag, user) ?? true;
    }

    /**
     * The value of every flag the client is told about, for this user. Only the answer goes out, never
     * who the flag is on for.
     */
    private getClientFeatureFlags(user: User): Partial<Record<FeatureFlagName, boolean>> {
        return Object.fromEntries(
            getClientFeatureFlagNames(this.featureFlagDefinitions).map((flag) => [flag, this.isFeatureEnabledFor(flag, user)])
        );
    }

    private sendFeatureFlagsUnavailableResponse(res: Response) {
        return res.status(503).json({
            success: false,
            message: 'Feature flags are unavailable because there is no database connection'
        });
    }

    /**
     * Rejects a request that would start a new game while games are disabled. 503 rather than 403,
     * since this is a temporary server state rather than a permissions problem.
     */
    private sendGamesDisabledResponse(res: Response) {
        return res.status(503).json({ success: false, message: this.getMaintenanceMessage() });
    }

    /**
     * Whether a user may add or remove a cosmetic of this type. Moderators curate cardbacks; every
     * other type belongs to admins. Both cosmetics routes already require Moderator, so this is the
     * second half of that check rather than the whole of it.
     *
     * An unrecognised or missing type falls to the admin branch, so a type added later is locked
     * down until someone decides otherwise rather than being open by omission.
     */
    private canManageCosmeticType(apiPath: string, userId: string, type: RegisteredCosmeticType | undefined): boolean {
        if (type === RegisteredCosmeticType.Cardback) {
            return true;
        }

        return checkServerRoleUserPrivileges(apiPath, userId, ServerRole.Admin, this.serverRoleUsersCache).success;
    }

    /** The role lists as the admin role editor shows them: each role's users, and who last changed them, with usernames. */
    private async buildServerRolesResponseAsync(lists: IServerRoleUsersListsEntity) {
        const roles = Object.values(ServerRole);
        const usernames = await this.userFactory.getUsernamesAsync([
            ...roles.flatMap((role) => lists[role].map((holder) => holder.id)),
            ...(lists.updatedById !== undefined ? [lists.updatedById] : [])
        ]);

        return {
            success: true,
            roles: Object.fromEntries(roles.map((role) => [
                role,
                lists[role].map((holder) => ({
                    id: holder.id,
                    username: usernames.get(holder.id) ?? null,
                    note: holder.note ?? null
                }))
            ])),
            updatedAt: lists.updatedAt ?? null,
            // the username, as the role editor shows it; the stored lists keep the id
            updatedBy: lists.updatedById !== undefined ? usernames.get(lists.updatedById) ?? lists.updatedById : null
        };
    }

    /** Each flag as the admin panel shows it: with the users in `userIds` and their usernames, null for an id with no account. */
    private async withFeatureFlagUsersAsync(flags: IFeatureFlagState[]) {
        const usernames = await this.userFactory.getUsernamesAsync(flags.flatMap((flag) => flag.userIds));

        return flags.map((flag) => ({
            ...flag,
            users: flag.userIds.map((id) => ({ id, username: usernames.get(id) ?? null }))
        }));
    }

    /**
     * The subset of server settings that is safe to expose to any client.
     */
    private getPublicServerSettings() {
        const settings = this.serverSettingsCache?.getSettings();
        return {
            gamesEnabled: this.areGamesEnabled(),
            maintenanceMessage: settings?.maintenanceMessage,
            updatedBy: settings?.updatedBy,
            updatedAt: settings?.updatedAt
        };
    }


    private static readonly reportActionTargetErrors: Record<ReportActionTargetError, { status: number; message: string }> = {
        notFound: { status: 404, message: 'Report not found' },
        notParticipant: { status: 400, message: 'Player is not part of this report' },
        closed: { status: 409, message: 'Report is closed; reopen it to take action from it' },
    };

    private getModerator(user: User): IModerator {
        return { id: user.getId(), username: user.getUsername() };
    }

    private sendPlayerReportUpdateResult(res: Response, result: PlayerReportUpdateResult) {
        // Narrow on the property, not `success`: the project builds without strictNullChecks
        if ('report' in result) {
            return res.status(200).json({ success: true, report: result.report });
        }
        return res.status(result.reason === 'notFound' ? 404 : 409).json({ success: false, message: result.message });
    }

    /**
     * Creates an auth middleware function with the GameServer instance injected.
     * @param routeName - Optional name for logging
     * @param serverRoleRequired - Optional server role required for access
     * @returns Express middleware function
     */
    private buildAuthMiddleware(routeName?: string, serverRoleRequired?: ServerRole) {
        return authMiddleware(this, routeName, serverRoleRequired);
    }

    /** The factory (and so the account and profile cache) every request and socket is authenticated through. */
    public getUserFactory(): UserFactory {
        return this.userFactory;
    }

    /**
     * Builds a ModerationAction suitable for the FE from the CacheEntry
     * @param entry - The Cache ActiveModAction object
     * @param hasSeen - The boolean that tells us whether a user has seen the Mod action popup
     * @private
     */
    private buildModerationFromCacheEntry(entry: IActiveModActionCacheEntry, hasSeen: boolean): IModerationAction {
        const expiresAt = new Date(entry.expiresAt);
        const now = this.scheduler.currentDate();
        const daysRemaining = Math.max(0, Math.ceil((expiresAt.getTime() - now.getTime()) / (24 * 60 * 60 * 1000)));

        return {
            daysRemaining,
            endDate: entry.expiresAt,
            hasSeen,
            moderationType: ModerationType.Mute,
        };
    }

    // dev only endpoints
    private setupDevAppRoutes(app: express.Application) {
        app.get('/api/test-game-setups', (_, res, next) => {
            try {
                const testSetupFilenames = this.getTestSetupGames();
                return res.json(testSetupFilenames);
            } catch (err) {
                logger.error('GameServer: Error in test-game=setups:', err);
                next(err);
            }
        });

        // a legal decklist built from the local card data, so local testing never needs a third-party deck link
        app.get('/api/test-deck', (req, res) => {
            const { format: requestedFormat = SwuGameFormat.Premier, cardPool: requestedCardPool = CardPool.Current } = req.query;
            const [format] = typeof requestedFormat === 'string' ? EnumHelpers.tryConvertToEnum(requestedFormat, SwuGameFormat) : [];
            const [cardPool] = typeof requestedCardPool === 'string' ? EnumHelpers.tryConvertToEnum(requestedCardPool, CardPool) : [];
            if (!format || !cardPool) {
                return res.status(400).json({ success: false, message: `Unknown format or card pool: ${String(requestedFormat)}/${String(requestedCardPool)}` });
            }

            try {
                const deck = buildTestDecklist(this.deckValidator, { format, cardPool });
                return res.status(200).json({ success: true, deck });
            } catch (err) {
                return res.status(400).json({ success: false, message: err.message });
            }
        });

        app.post('/api/start-test-game', authMiddleware(this, 'start-test-game', undefined, true), async (req, res, next) => {
            const { filename } = req.body;
            try {
                if (!this.areGamesEnabled()) {
                    return this.sendGamesDisabledResponse(res);
                }

                await this.startTestGame(filename, req.user as User);
                return res.status(200).json({ success: true });
            } catch (err) {
                logger.error('GameServer: Error in start-test=game:', err);
                next(err);
            }
        });

        // deletes all cosmetics from the database
        app.delete('/api/cosmetics', this.buildAuthMiddleware('clear-all-cosmetics', ServerRole.Admin), async (req, res, next) => {
            try {
                if (!this.cosmeticsService) {
                    return res.status(503).json({ success: false, message: 'Cosmetics service unavailable' });
                }
                const result = await this.cosmeticsService.clearAllCosmeticsAsync();
                return res.status(200).json({
                    success: true,
                    deletedCount: result.deletedCount
                });
            } catch (error) {
                logger.error('GameServer (clear-all-cosmetics) Server error:', error);
                next(error);
            }
        });

        // resets cosmetics to the default set from file
        app.post('/api/cosmetics-reset', this.buildAuthMiddleware('reset-cosmetics', ServerRole.Admin), async (req, res, next) => {
            try {
                if (!this.cosmeticsService) {
                    return res.status(503).json({ success: false, message: 'Cosmetics service unavailable' });
                }
                const result = await this.cosmeticsService.resetCosmeticsAsync(CosmeticsService.defaultCosmetics);
                return res.status(200).json({
                    success: true,
                    message: `Cosmetics reset to defaults (${result.deletedCount.deletedCount} items cleared, ${result.initializedCount.initializedCount} items initialized)`,
                    deletedCount: result.deletedCount.deletedCount
                });
            } catch (error) {
                logger.error('GameServer (reset-cosmetics) Server error:', error);
                next(error);
            }
        });
    }

    private setUserLobbyMapping(user: User, lobbyId: string, role: UserRole): void {
        this.userLobbyMap.set(user.getId(), { lobbyId, role, isAuthenticated: user.isAuthenticatedUser() });
    }

    /**
     * Whether `user` may not start spectating another game yet: of the limits it has reached, the one with the longest
     * wait, so that once the wait is over no limit still refuses it. Null if it may.
     */
    private spectatingRefusal(user: User): ISpectatingRefusal | null {
        const refusals = [this.spectatingHoursRefusal(user), this.spectatorJoinRefusal(user)].filter((refusal): refusal is ISpectatingRefusal => refusal !== null);
        return refusals.reduce<ISpectatingRefusal | null>((longest, refusal) => (longest && longest.waitMs >= refusal.waitMs ? longest : refusal), null);
    }

    /** Whether `user` has started spectating too many games recently to start another ({@link spectatorJoinLimit}). */
    private spectatorJoinRefusal(user: User): ISpectatingRefusal | null {
        const waitMs = this.spectatorJoins.msUntilAllowed(user.getId(), spectatorJoinLimit.perWindow);
        return waitMs > 0
            ? {
                limit: SpectatingLimit.JoinRate,
                waitMs,
                message: `You have started spectating too many games recently. You can spectate another game in ${describeWait(waitMs)}.`,
            }
            : null;
    }

    /** Whether `user` has spectated in too many of the last 24 hours to start spectating another game ({@link spectatingHoursLimit}). */
    private spectatingHoursRefusal(user: User): ISpectatingRefusal | null {
        const waitMs = this.spectatingHours.msUntilAllowed(user.getId(), spectatingHoursLimit.maxHours);
        return waitMs > 0
            ? {
                limit: SpectatingLimit.Hours,
                waitMs,
                message: `You have spectated games for most of the last 24 hours. You can spectate again in ${describeWait(waitMs)}.`,
            }
            : null;
    }

    /** Records that the spectator `userId` is watching a game this hour, an hour toward {@link spectatingHoursLimit}. */
    public recordSpectatingHour(userId: string): void {
        this.spectatingHours.record(userId);
    }

    /**
     * Whether an anonymous user is presenting an id that is registered, in a lobby or in the queue, to a
     * logged-in user. Anonymous ids come from the client, so this stops an anonymous request taking over
     * that user's lobby seat or queue entry. A logged-in user's id is proven by their token, so a logged-in
     * user is never refused here.
     */
    private isAnonymousUserClaimingAuthenticatedId(user: User): boolean {
        if (user.isAuthenticatedUser()) {
            return false;
        }

        if (this.userLobbyMap.get(user.getId())?.isAuthenticated) {
            return true;
        }

        return !!this.queue.findPlayer(user.getId())?.player.user.isAuthenticatedUser();
    }

    /**
     * Removes any anonymous registration of a logged-in user's id, in a lobby or in the queue. Only an
     * anonymous request presenting that id can have made one, so the token-verified owner takes precedence.
     */
    private evictAnonymousClaimsOnId(user: User): void {
        if (!user.isAuthenticatedUser()) {
            return;
        }

        const userId = user.getId();

        const lobbyEntry = this.userLobbyMap.get(userId);
        if (lobbyEntry && !lobbyEntry.isAuthenticated) {
            logger.warn(`GameServer: evicting an anonymous registration of logged-in user ${userId}'s id from lobby ${lobbyEntry.lobbyId}`, { userId });
            this.userLobbyMap.delete(userId);

            const lobby = this.lobbies.get(lobbyEntry.lobbyId);
            const impostorSocket = lobby?.users.find((u) => u.id === userId)?.socket;
            impostorSocket?.removeEventsListeners(['disconnect']);
            impostorSocket?.disconnect();
            this.removeUserMaybeCleanupLobby(lobby, userId);
        }

        const queueEntry = this.queue.findPlayer(userId);
        if (queueEntry && !queueEntry.player.user.isAuthenticatedUser()) {
            logger.warn(`GameServer: evicting an anonymous queue entry for logged-in user ${userId}'s id`, { userId });
            queueEntry.player.socket?.removeEventsListeners(['disconnect']);
            queueEntry.player.socket?.disconnect();
            this.queue.removePlayer(userId, 'Anonymous registration of a logged-in user\'s id');
        }
    }

    private canUserJoinNewLobby(user: User) {
        const userId = user.getId();

        this.evictAnonymousClaimsOnId(user);
        if (this.isAnonymousUserClaimingAuthenticatedId(user)) {
            logger.warn(`GameServer: anonymous user ${userId} blocked from joining because their id is registered to a logged-in user`, { userId });
            return false;
        }

        // player ditched out of a matchmaking game, make them wait 20s
        const playerLeftMatchmakingTime = this.playerMatchmakingDisconnectedTime.get(userId);
        if (playerLeftMatchmakingTime) {
            const elapsedSeconds = Math.floor((this.scheduler.now() - playerLeftMatchmakingTime.getTime()) / 1000);
            if (elapsedSeconds < 20) {
                logger.info(`GameServer: user ${userId} blocked from joining due to leaving a matchmaking game during coundown`);
                return false;
            }

            this.playerMatchmakingDisconnectedTime.delete(userId);
        }

        // Active lobbies retain the 60s activity guard. Completed matches can be left immediately, and so can a lobby
        // the user was alone in and has lost their connection to (e.g. closed the tab), since nobody is waiting on them.
        // Stale memberships, including users who never connected, fall through to cleanup.
        const previousLobbyForUser = this.userLobbyMap.get(userId)?.lobbyId;
        if (previousLobbyForUser) {
            const previousRole = this.userLobbyMap.get(userId)?.role;
            const previousLobby = this.lobbies.get(previousLobbyForUser);
            if (previousLobby) {
                const userLastActivity = previousLobby.getLastActivityForUser(userId);

                if (previousRole === UserRole.Player && !previousLobby.isMatchComplete && !previousLobby.isAbandonedBy(userId) && userLastActivity != null) {
                    const elapsedSeconds = Math.floor((this.scheduler.now() - userLastActivity.getTime()) / 1000);
                    if (elapsedSeconds < 60) {
                        logger.info(`GameServer: user ${userId} blocked from joining due to still being in lobby ${previousLobby.id}`);
                        return false;
                    }
                }

                if (previousRole === UserRole.Player && previousLobby.isMatchComplete) {
                    // The result screen may still be open in another tab. Retire its socket before
                    // transferring the user so a late disconnect/requeue cannot affect the new session.
                    const previousSocket = previousLobby.users.find((u) => u.id === userId)?.socket;
                    previousSocket?.removeEventsListeners(['disconnect', 'game', 'lobby', 'requeue']);
                    previousSocket?.disconnect();
                }

                this.userLobbyMap.delete(userId);
                this.removeUserMaybeCleanupLobby(previousLobby, userId);
            } else {
                this.userLobbyMap.delete(userId);
            }
        }

        if (this.queue.findPlayer(userId)) {
            this.queue.removePlayer(userId, 'User made an API call for creating / joining / queueing');
        }

        return true;
    }

    /**
     * Validates that the user is allowed to access a Bo3 game mode.
     * Anonymous users are not allowed to create/join public Bo3 lobbies or queue for Bo3 matches.
     * In development mode, this restriction is disabled unless FORCE_BLOCK_BO3_ANON_LOCAL is set to 'true'.
     * @param user The user attempting the action
     * @param gamesToWinMode The game mode being requested
     * @param isPrivate Whether the lobby is private (always true for queue operations)
     * @param operation Description of the operation for the error message
     * @returns An error message if access is denied, or null if access is allowed
     */
    private validateBo3Access(user: User, gamesToWinMode: GamesToWinMode, isPrivate: boolean, operation: string): string | null {
        if (gamesToWinMode !== GamesToWinMode.BestOfThree) {
            return null; // Not Bo3, no restriction
        }
        if (isPrivate || user.isAuthenticatedUser()) {
            return null; // Private lobby or authenticated user, allowed
        }
        // some environments allow anonymous Bo3 access
        if (this.config.allowAnonymousBestOfThree) {
            return null;
        }
        return `You must be logged in to ${operation}`;
    }

    public getUserLobbyId(userId: string): string | undefined {
        return this.userLobbyMap.get(userId)?.lobbyId;
    }

    private fetchDeckLinkAsync(deckLink: string): Promise<ISwuDbFormatDecklist> {
        return DeckLinkResolver.fetchDeckLinkAsync(deckLink, this.swuDbDeckFetcher, this.meleeDeckFetcher);
    }

    /**
     * Resolves the deck input for endpoints that accept either a pre-resolved
     * `deck` payload or a supported deck link to be fetched server-side.
     *
     * If `swudbLink` is provided, fetches the deck from the matching backend
     * resolver. On failure, writes the appropriate error
     * response to `res` and returns `null` so the caller can short-circuit.
     *
     * If only `deck` is provided, returns it unchanged. If neither is
     * provided, writes a 400 to `res` and returns `null`.
     */
    private async resolveDeckInputAsync(
        body: { deck?: ISwuDbFormatDecklist; swudbLink?: string },
        res: express.Response
    ): Promise<ISwuDbFormatDecklist | null> {
        if (typeof body.swudbLink === 'string' && body.swudbLink.trim().length > 0) {
            try {
                return await this.fetchDeckLinkAsync(body.swudbLink);
            } catch (err) {
                if (err instanceof DeckFetchError) {
                    res.status(err.status).json({ success: false, error: err.message });
                    return null;
                }
                logger.error('GameServer (resolveDeckInputAsync): unexpected error resolving deck link', err);
                res.status(500).json({ success: false, error: 'Failed to resolve deck link' });
                return null;
            }
        }

        if (body.deck) {
            return body.deck;
        }

        res.status(400).json({ success: false, error: 'No deck or swudbLink provided' });
        return null;
    }

    // method for validating the deck via API
    private async processDeckValidation(
        deck: ISwuDbFormatDecklist,
        isLobby: boolean,
        validationProperties: IDeckValidationProperties,
        res: express.Response,
        onValid: () => Promise<void> | void
    ): Promise<void> {
        const validationResults = this.deckValidator.validateSwuDbDeck(deck, validationProperties);

        const filteredResults = isLobby
            ? DeckValidator.filterOutSideboardingErrors(validationResults)
            : validationResults;

        if (Object.keys(filteredResults).length > 0) {
            res.status(400).json({
                success: false,
                errors: filteredResults,
            });
            return;
        }
        await onValid();
    }

    private getOngoingGamesData() {
        const ongoingGames = [];
        let numberOfOngoingGames = 0;

        // Loop through all lobbies and check if they have an ongoing game
        // reverse the order of lobbies so newest games are first
        for (const lobby of Array.from(this.lobbies.values()).reverse()) {
            if (lobby.hasStartedGame()) {
                const gameState = lobby.getGamePreview();
                if (gameState) {
                    numberOfOngoingGames++;

                    // don't show entries for private games, nor for a game that has ended, which is counted until its
                    // lobby moves on but can't be joined
                    if (lobby.matchmakingType !== MatchmakingType.PrivateLobby && lobby.isOpenToNewSpectators) {
                        ongoingGames.push(gameState);
                    }
                }
            }
        }

        return {
            numberOfOngoingGames,
            ongoingGames
        };
    }

    private getGameAndPlayerCounts() {
        let playerCount = 0;
        let spectatorCount = 0;
        let anonymousPlayerCount = 0;
        let anonymousSpectatorCount = 0;
        let totalGameCount = 0;

        for (const lobby of this.lobbies.values()) {
            if (lobby.hasStartedGame() && lobby.getGamePreview()) {
                totalGameCount++;
                playerCount += lobby.users.length;
                spectatorCount += lobby.spectators.length;

                anonymousPlayerCount += lobby.users.filter((user) => user.socket?.user?.isAnonymousUser() === true).length;
                anonymousSpectatorCount += lobby.spectators.filter((spectator) => spectator.socket?.user?.isAnonymousUser() === true).length;
            }
        }

        const totalUserCount = playerCount + spectatorCount;

        return {
            totalGameCount,
            totalUserCount,
            playerCount,
            spectatorCount,
            anonymousPlayerCount,
            anonymousSpectatorCount
        };
    }

    private lobbiesWithOpenSeat() {
        return new Map(
            Array.from(this.lobbies.entries()).filter(([, lobby]) =>
                !lobby.isFilled() &&
                lobby.isOpenToJoinRequests &&
                lobby.hasConnectedPlayer()
            )
        );
    }

    /**
     * Creates a new custom lobby owned by `user`, with `user` in it and mapped to it.
     *
     * @param user - The user creating the lobby, who becomes its owner.
     * @param deck - The deck that user brings.
     * @param isPrivate - Whether the lobby is joined only by its link.
     */
    private createLobby(
        lobbyName: string,
        user: User,
        deck: Deck,
        format: SwuGameFormat,
        gamesToWinMode: GamesToWinMode,
        isPrivate: boolean,
        cardPool: CardPool = CardPool.Current
    ) {
        if (!user) {
            throw new Error('User must be provided to create a lobby');
        }

        const lobby = new Lobby(
            lobbyName,
            isPrivate ? MatchmakingType.PrivateLobby : MatchmakingType.PublicLobby,
            format,
            gamesToWinMode,
            cardPool,
            this.cardDataGetter,
            this.deckValidator,
            this,
            this.discordDispatcher,
            this.scheduler,
            this.config,
            this.testGameBuilder
        );
        this.lobbies.set(lobby.id, lobby);
        lobby.createLobbyUser(user, deck);
        lobby.setLobbyOwner(user.getId());
        this.setUserLobbyMapping(user, lobby.id, UserRole.Player);
        lobby.startOwnerConnectWindow();
    }

    /**
     * Lets go of `userId`, who was given a seat in `lobby` but never connected to it ({@link Lobby.startOwnerConnectWindow}),
     * and of the lobby if nobody else is in it.
     */
    public removeUserWhoNeverConnected(lobby: Lobby, userId: string): void {
        if (this.userLobbyMap.get(userId)?.lobbyId === lobby.id) {
            this.userLobbyMap.delete(userId);
        }
        this.removeUserMaybeCleanupLobby(lobby, userId);
    }

    private async startTestGame(filename: string, requestingUser: User) {
        Contract.assertEqual(process.env.ENVIRONMENT, 'development', 'Test games are only available in development');
        Contract.assertTrue(requestingUser.isAuthenticatedUser(), 'Test games require authentication');
        const order66 = await this.userFactory.createDevelopmentTestUserAsync('order66');
        const theWay = await this.userFactory.createDevelopmentTestUserAsync('this-is-the-way');
        Contract.assertNotNullLike(order66, 'Development test account Order66 is unavailable');
        Contract.assertNotNullLike(theWay, 'Development test account ThisIsTheWay is unavailable');
        Contract.assertTrue(
            requestingUser.getId() === order66.getId() || requestingUser.getId() === theWay.getId(),
            `User ${requestingUser.getId()} is not a development test account`
        );
        Contract.assertTrue(typeof filename === 'string' && filename.length > 0, 'A test setup filename is required');
        // only files directly in test/gameSetups may be loaded
        const testJSONPath = path.resolve(__dirname, '../../../test/gameSetups', path.basename(filename));
        Contract.assertTrue(fs.existsSync(testJSONPath), `Test game setup file ${testJSONPath} doesn't exist`);
        const setupData = JSON.parse(fs.readFileSync(testJSONPath, 'utf8'));

        await this.startScriptedGameAsync(setupData, order66, theWay);
    }

    /**
     * Builds a lobby whose game is set up from `setupData` (a board in the `setupTestAsync` schema), with `player1` and
     * `player2` seated in it, ready for their sockets to connect. `start-test-game` uses it with a file and the
     * development accounts; the server test harness, with a board written in a spec. A test game runs free undo, has no
     * action timers and is a best-of-one unless `options` say otherwise; a setup with `enableConfirmationToUndo` and no
     * `options.undoMode` runs request mode.
     */
    protected async startScriptedGameAsync(setupData: any, player1: User, player2: User, options: IScriptedGameOptions = {}): Promise<Lobby> {
        // A setup may pin a format and card pool so format-dependent behavior (e.g. "name a card" options) can be
        // tested locally. Without one, test games stay Open / Unlimited.
        const format = setupData.format != null
            ? EnumHelpers.checkConvertToEnum(setupData.format, SwuGameFormat)[0]
            : SwuGameFormat.Open;
        const cardPool = setupData.cardPool != null
            ? EnumHelpers.checkConvertToEnum(setupData.cardPool, CardPool)[0]
            : (setupData.format != null ? CardPool.Current : CardPool.Unlimited);

        const lobby = new Lobby(
            'Test Game',
            MatchmakingType.PublicLobby,
            format,
            options.gamesToWinMode ?? GamesToWinMode.BestOfOne,
            cardPool,
            this.cardDataGetter,
            this.deckValidator,
            this,
            this.discordDispatcher,
            this.scheduler,
            this.config,
            this.testGameBuilder
        );
        try {
            lobby.createLobbyUser(player1);
            lobby.createLobbyUser(player2);
            await lobby.startTestGameAsync(
                setupData,
                { id: player1.getId(), username: player1.getUsername() },
                { id: player2.getId(), username: player2.getUsername() },
                options
            );
        } catch (error) {
            lobby.cleanLobby();
            throw error;
        }
        this.lobbies.set(lobby.id, lobby);
        this.setUserLobbyMapping(player1, lobby.id, UserRole.Player);
        this.setUserLobbyMapping(player2, lobby.id, UserRole.Player);
        return lobby;
    }

    private getTestSetupGames() {
        const testGamesDirPath = path.resolve(__dirname, '../../../test/gameSetups');
        if (!fs.existsSync(testGamesDirPath)) {
            return [];
        }

        return fs.readdirSync(testGamesDirPath).filter((file) => {
            const filePath = path.join(testGamesDirPath, file);
            return fs.lstatSync(filePath).isFile();
        });
    }

    public registerDisconnect(socket: Socket, userId: string) {
        if (socket.eventContainsListener('disconnect')) {
            socket.removeEventsListeners(['disconnect']);
        }

        socket.registerEvent('disconnect', () => {
            this.onSocketDisconnected(socket.socket, userId);
        });
    }

    /**
     * As {@link registerDisconnect}, for a player matched into a quick lobby whose game has not started: the shorter
     * grace window of matchmaking, after which they are held out of it for a while ({@link removePlayerWhoLeftMatch}).
     */
    private registerMatchmakingDisconnect(socket: Socket, userId: string) {
        if (socket.eventContainsListener('disconnect')) {
            socket.removeEventsListeners(['disconnect']);
        }

        socket.registerEvent('disconnect', () => {
            this.onSocketDisconnected(socket.socket, userId, GameServer.MatchmakingDisconnectGraceSeconds, true);
        });
    }

    /**
     * Runs the socket.io authentication middleware: authenticates the socket and signals the result
     * via the middleware `next` callback. A thin wrapper around {@link authenticateSocketAsync},
     * kept as its own method so it is directly testable without going through socket.io's
     * callback-style `next`.
     */
    public async runSocketAuthMiddlewareAsync(
        socket: IOSocket<DefaultEventsMap, DefaultEventsMap, DefaultEventsMap, SocketData>,
        next: (err?: ExtendedError) => void
    ): Promise<void> {
        const result = await this.authenticateSocketAsync(socket);
        if (isSuccessfulSocketAuth(result)) {
            socket.data.user = result.user;
            next();
        } else {
            next(new Error(result.errorMessage));
        }
    }

    /**
     * Authenticates a newly connecting socket, deriving a {@link User} from its handshake: with a NextAuth
     * JWT, the account that token belongs to (identity and profile come from server-side records only);
     * with no token, anonymous query data.
     */
    public async authenticateSocketAsync(socket: IRawGameSocket): Promise<ISocketAuthResult> {
        try {
            // Get token from handshake auth
            const token = socket.handshake.auth.token;
            let user: User;

            // Case 1: Token is present - authenticated user flow
            if (token) {
                user = await this.userFactory.resolveUserFromTokenAsync(token);
            // Case 2: No token - create anonymous user
            } else {
                user = this.userFactory.createAnonymousUserFromQuery(socket.handshake.query);
            }

            // we check if we have an actual user
            if (user.isAnonymousUser() || user.isAuthenticatedUser()) {
                return { success: true, user };
            }
            logger.error('Socket connection rejected: Error when creating user, no valid authentication provided');
            return { success: false, errorMessage: 'Authentication failed' };
        } catch (error) {
            logger.error('Socket auth middleware error:', error);
            return { success: false, errorMessage: 'Authentication error' };
        }
    }

    /**
     * Handles a newly established socket connection: routes it to a lobby, queue entry or spectator
     * slot via {@link onConnectionAsync}, then registers the `manualDisconnect` app-level event.
     */
    public async handleSocketConnectionAsync(socket: IRawGameSocket): Promise<void> {
        try {
            await this.onConnectionAsync(socket);
            socket.on('manualDisconnect', () => {
                try {
                    socket.data.manualDisconnect = true;
                    socket.disconnect();
                } catch (err) {
                    logger.error('GameServer: Error in manualDisconnect:', err);
                }
            });
        } catch (err) {
            logger.error('GameServer: Error in socket connection:', err);

            // a socket the server failed to route is closed rather than left open with nothing to do
            if (socket.connected) {
                socket.emit('connection_error', 'Connection error, please try again');
                socket.disconnect();
            }
        }
    }

    public async onConnectionAsync(ioSocket: IRawGameSocket): Promise<void> {
        const user = ioSocket.data.user as User;
        const isSpectator = ioSocket.handshake.query.spectator === 'true';

        if (!ioSocket.data.user) {
            logger.warn('GameServer: socket connected with no user, disconnecting');
            ioSocket.disconnect();
            return Promise.resolve();
        }

        const requestedLobby = parseRequestedLobby(ioSocket.handshake.query.lobby);
        if (!requestedLobby) {
            logger.warn(`GameServer: socket for user ${user.getId()} connected without a readable lobby field, disconnecting`, { userId: user.getId() });
            ioSocket.emit('connection_error', 'Connection error, please try again');
            ioSocket.disconnect();
            return Promise.resolve();
        }

        this.evictAnonymousClaimsOnId(user);
        const lobbyUserEntry = this.userLobbyMap.get(user.getId());

        if (this.isAnonymousUserClaimingAuthenticatedId(user)) {
            logger.warn(`GameServer: anonymous user ${user.getId()} attempted to connect with an id registered to a logged-in user, disconnecting`, { userId: user.getId() });
            ioSocket.emit('connection_error', 'Connection error, please try again');
            ioSocket.disconnect();
            return Promise.resolve();
        }
        // 0. If user is spectator
        if (isSpectator) {
            if (!this.config.allowAnonymousSpectators && user.isAnonymousUser()) {
                logger.warn(`GameServer: anonymous user ${user.getId()} attempted to connect as spectator to a lobby, disconnecting`);
                ioSocket.disconnect();
                return Promise.resolve();
            }
            // Check if user is registered as a spectator
            if (!lobbyUserEntry || lobbyUserEntry.role !== UserRole.Spectator) {
                logger.warn(`GameServer: User ${user.getId()} attempted to connect as spectator but is not registered in any lobby, disconnecting`);
                ioSocket.disconnect();
                return Promise.resolve();
            }
            const lobbyId = this.userLobbyMap.get(user.getId()).lobbyId;
            const lobby = this.lobbies.get(lobbyId);

            if (!lobby || !lobby.hasStartedGame()) {
                logger.warn(`GameServer: No lobby or ongoing game for spectator ${user.getId()}, disconnecting`);
                this.userLobbyMap.delete(user.getId());
                ioSocket.disconnect();
                return Promise.resolve();
            }

            if (!lobby.spectationAllowed) {
                logger.warn(`GameServer: Spectation not allowed for lobby ${lobby.id}, disconnecting spectator ${user.getId()}`);
                this.userLobbyMap.delete(user.getId());
                ioSocket.disconnect();
                return Promise.resolve();
            }

            // once the game has ended, only those already watching it get back in (a reconnect or a second tab)
            if (!lobby.hasSpectator(user.getId()) && !lobby.isOpenToNewSpectators) {
                logger.info(`GameServer: Game in lobby ${lobby.id} has ended, disconnecting new spectator ${user.getId()}`, { userId: user.getId(), lobbyId: lobby.id });
                this.userLobbyMap.delete(user.getId());
                ioSocket.emit('connection_error', 'This game has ended');
                ioSocket.disconnect();
                return Promise.resolve();
            }

            const socket = new Socket(ioSocket);
            this.registerDisconnect(socket, user.getId());
            lobby.addSpectator(user, socket);
            return Promise.resolve();
        }

        // 1. If user is already in a lobby
        if (lobbyUserEntry) {
            // we check the role if it is correct
            if (lobbyUserEntry.role !== UserRole.Player) {
                logger.warn(`GameServer: User ${user.getId()} tried to join lobby with ${lobbyUserEntry.role} instead of ${UserRole.Player}, disconnecting`);
                ioSocket.disconnect();
                return Promise.resolve();
            }
            const lobbyId = lobbyUserEntry.lobbyId;
            const lobby = this.lobbies.get(lobbyId);

            if (!lobby) {
                this.userLobbyMap.delete(user.getId());
                logger.warn(`GameServer: Found no lobby for user ${user.getId()}, disconnecting`);
                ioSocket.emit('connection_error', 'Lobby does not exist');
                ioSocket.disconnect();
                return Promise.resolve();
            }

            // there can be a race condition where two users hit `join-lobby` at the same time, so we need to check if the lobby is filled already
            if (lobby.isFilled() && !lobby.hasPlayer(user.getId())) {
                logger.warn(`GameServer: Lobby is full for user ${user.getId()}, disconnecting`);
                ioSocket.emit('connection_error', 'Lobby is full');
                this.userLobbyMap.delete(user.getId());
                ioSocket.disconnect();
                return Promise.resolve();
            }

            // a user mapped here who is not in the lobby yet came through `join-lobby`, which only seats a player in a
            // public lobby that has not had a game; the lobby may have changed since that call
            if (!lobby.hasPlayer(user.getId()) && !lobby.isOpenToJoinRequests) {
                logger.warn(`GameServer: Lobby ${lobby.id} no longer takes a player through join-lobby, disconnecting user ${user.getId()}`, { userId: user.getId(), lobbyId: lobby.id });
                ioSocket.emit('connection_error', 'Lobby is not open to join');
                this.userLobbyMap.delete(user.getId());
                ioSocket.disconnect();
                return Promise.resolve();
            }

            // we get the user from the lobby since this way we can be sure it's the correct one.
            const socket = new Socket(ioSocket);

            try {
                await lobby.addLobbyUserAsync(user, socket);
            } catch (err) {
                this.userLobbyMap.delete(user.getId());
                ioSocket.emit('connection_error', 'Error connecting to lobby');
                ioSocket.disconnect();
                throw err;
            }

            // If a user refreshes while they are matched with another player in the queue they lose the requeue listener
            // this is why we reinitialize the requeue listener
            if (lobby.matchmakingType === MatchmakingType.Quick) {
                if (!socket.eventContainsListener('requeue')) {
                    const lobbyUser = lobby.users.find((u) => u.id === user.getId());
                    socket.registerEvent('requeue', () => this.requeueUser(
                        socket,
                        lobby.queueFormatKey,
                        user,
                        lobbyUser?.deck?.originalDeckList,
                        lobbyUser?.matchmakingSearchContext?.preference
                    ));
                }
            }

            // a matched player keeps matchmaking's handling of a dropped connection until their game starts, whether or
            // not they reconnected in between
            if (lobby.matchmakingType === MatchmakingType.Quick && !lobby.hasStartedGame()) {
                this.registerMatchmakingDisconnect(socket, user.getId());
            } else {
                this.registerDisconnect(socket, user.getId());
            }
            return Promise.resolve();
        }

        // 2. If user connected to the lobby via a link.
        if (requestedLobby?.lobbyId) {
            const lobby = this.lobbies.get(requestedLobby.lobbyId);
            if (!lobby) {
                logger.warn(`GameServer: No lobby with this link for user ${user.getId()}, disconnecting`);
                ioSocket.disconnect();
                return Promise.resolve();
            }

            // check if the lobby is full
            if (lobby.isFilled() || lobby.hasStartedGame()) {
                logger.warn(`GameServer: Requested lobby ${requestedLobby.lobbyId} is full or already in game, disconnecting user ${user.getId()}`);
                ioSocket.disconnect();
                return Promise.resolve();
            }

            const socket = new Socket(ioSocket);

            // check if user is already in a lobby
            if (!this.canUserJoinNewLobby(user)) {
                logger.warn(`GameServer: User ${user.getId()} is already in a different lobby, disconnecting`);
                ioSocket.disconnect();
                return Promise.resolve();
            }

            // Check Bo3 access restrictions for anonymous users joining via link
            const bo3AccessError = this.validateBo3Access(user, lobby.gamesToWinMode, lobby.isPrivate, 'join a public best of three lobby');
            if (bo3AccessError) {
                logger.info(`GameServer (onConnectionAsync): Anonymous user ${user.getId()} blocked from joining public Bo3 lobby ${lobby.id} via link`);
                ioSocket.emit('connection_error', bo3AccessError);
                ioSocket.disconnect();
                return Promise.resolve();
            }

            await lobby.addLobbyUserAsync(user, socket);
            this.setUserLobbyMapping(user, lobby.id, UserRole.Player);
            this.registerDisconnect(socket, user.getId());
            return Promise.resolve();
        }

        // 3. if they are not in the lobby they could be in a queue
        const queueEntry = this.queue.findPlayer(user.getId());
        if (queueEntry) {
            const queuedPlayer = queueEntry.player;

            const socket = new Socket(ioSocket);

            // if there is an older socket, clean it up first
            if (queuedPlayer.socket && queuedPlayer.socket.id !== socket.id) {
                queuedPlayer.socket.removeEventsListeners(['disconnect']);
                queuedPlayer.socket.disconnect();
            }
            queuedPlayer.socket = socket;

            // handle queue-specific events and add lobby disconnect
            queuedPlayer.socket.registerEvent('disconnect', () => this.onQueueSocketDisconnected(socket, queueEntry.player));

            this.queue.connectPlayer(user.getId(), queuedPlayer.socket);

            return this.matchmakeAllQueuesAsync();
        }

        // A user should not get here
        ioSocket.emit('connection_error', 'Connection error, please try again');
        ioSocket.disconnect();
        // this can happen when someone tries to reconnect to the game but are out of the mapping TODO make a notification for the player
        logger.error(`GameServer: Error state when connecting to lobby/game, ${user.getId()} disconnecting`);

        return Promise.resolve();
    }

    /**
     * Put a user into the queue array. They always start with a null socket.
     */
    private enterQueue(
        format: SwuGameFormat,
        cardPool: CardPool,
        gamesToWinMode: GamesToWinMode,
        user: User,
        deck: ISwuDbFormatDecklist,
        matchmakingPreference: MatchmakingCompetitivenessPreference
    ): void {
        const formatKey: IQueueFormatKey = {
            format,
            cardPool,
            gamesToWinMode
        };

        this.queue.addPlayer(
            formatKey,
            {
                user,
                deck,
                matchmakingPreference,
                socket: null
            }
        );
    }

    private async matchmakeAllQueuesAsync(): Promise<void> {
        await this.taskScope.runAsync(async () => {
            if (this.matchmakingInProgress) {
                this.matchmakingRequested = true;
                return;
            }

            this.matchmakingInProgress = true;
            try {
                do {
                    this.matchmakingRequested = false;
                    await this.matchmakeReadyQueuesAsync();
                } while (this.matchmakingRequested);
            } finally {
                this.matchmakingInProgress = false;
            }
        });
    }

    private async matchmakeReadyQueuesAsync(): Promise<void> {
        // If there's a pending timer-based matchmaking task, clear it out
        if (this.matchmakingRetryTask) {
            this.matchmakingRetryTask.cancel();
            this.matchmakingRetryTask = undefined;
        }

        const formatsWithMatches = this.queue.findReadyFormats();
        const formatsNeedingRetry: IQueueFormatKey[] = [];

        for (const format of formatsWithMatches) {
            // track exceptions to avoid getting stuck in a loop
            let exceptionCount = 0;

            while (true) {
                let matchedPlayers: [QueuedPlayer, QueuedPlayer];

                // try-catch here so that all matchmaking doesn't halt on a single failure
                try {
                    matchedPlayers = this.queue.getNextMatchPair(format);

                    if (!matchedPlayers) {
                        formatsNeedingRetry.push(format);
                        break;
                    }

                    await this.matchmakeQueuePlayersAsync(format, matchedPlayers);
                } catch (error) {
                    logger.error(
                        `GameServer: Error matchmaking players ${matchedPlayers?.map((p) => p?.user?.getId()).join(', ')} for format ${format}`,
                        { error: { message: error.message, stack: error.stack } }
                    );

                    exceptionCount++;

                    if (exceptionCount > 10) {
                        // TODO: should we flush the queue here?
                        logger.error(`GameServer: Too many exceptions in matchmaking for format ${format}, moving to next queue`);
                        break;
                    }
                }
            }
        }

        const retryTimes = formatsNeedingRetry
            .map((format) => this.queue.getNextMatchAvailableAt(format))
            .filter((availableAt): availableAt is number => availableAt !== null);
        if (retryTimes.length > 0) {
            const delayMs = Math.max(minimumSchedulerDelayMs, Math.min(...retryTimes) - this.scheduler.now());
            this.matchmakingRetryTask = this.scheduler.setTimeout(
                () => this.matchmakeAllQueuesAsync(),
                delayMs,
                { message: 'GameServer: Error in scheduled matchmaking retry' }
            );
        }

        return Promise.resolve();
    }

    /**
     * Matchmake two users in a queue
     */
    private async matchmakeQueuePlayersAsync(format: IQueueFormatKey, [p1, p2]: [QueuedPlayer, QueuedPlayer]): Promise<void> {
        Contract.assertFalse(p1.user.getId() === p2.user.getId(), 'Cannot matchmake the same user');
        // Create a new Lobby
        const lobby = new Lobby(
            'Quick Game',
            MatchmakingType.Quick,
            format.format,
            format.gamesToWinMode,
            format.cardPool,
            this.cardDataGetter,
            this.deckValidator,
            this,
            this.discordDispatcher,
            this.scheduler,
            this.config
        );

        this.lobbies.set(lobby.id, lobby);

        // Create the 2 lobby users
        lobby.createLobbyUser(p1.user, p1.deck, getMatchmakingSearchContext(p1));
        lobby.createLobbyUser(p2.user, p2.deck, getMatchmakingSearchContext(p2));

        // Save user => lobby mapping
        this.setUserLobbyMapping(p1.user, lobby.id, UserRole.Player);
        this.setUserLobbyMapping(p2.user, lobby.id, UserRole.Player);

        // Attach their sockets to the lobby (if they exist)
        await this.setupQueueSocketAsync(p1, lobby);
        await this.setupQueueSocketAsync(p2, lobby);

        // this needs to be here since we only send start game via the LobbyOwner.
        lobby.setLobbyOwner(p1.user.getId());
        lobby.sendLobbyState();

        logger.info(`GameServer: Matched players ${p1.user.getId()} and ${p2.user.getId()} in lobby ${lobby.id}.`);

        return Promise.resolve();
    }

    private async setupQueueSocketAsync(player: QueuedPlayer, lobby: Lobby): Promise<void> {
        const socket = player?.socket;
        if (!socket) {
            return Promise.resolve();
        }

        // adding the user to a quick lobby also registers their `requeue` listener
        await lobby.addLobbyUserAsync(player.user, socket);
        socket.registerEvent('disconnect', () => this.onQueueSocketDisconnected(socket, player));

        return Promise.resolve();
    }

    /**
     * requeues the user and removes them from the previous lobby. If the lobby is empty, it cleans it up.
     * Passing searchStartedAt resumes a failed search; omitting it starts a new search.
     */
    public requeueUser(
        socket: Socket,
        format: IQueueFormatKey,
        user: User,
        deck: ISwuDbFormatDecklist,
        matchmakingPreference = MatchmakingCompetitivenessPreference.NoPreference,
        searchStartedAt?: number,
        preferencesPublishedAt?: IMatchmakingSearchContext['preferencesPublishedAt']
    ) {
        try {
            // Gated here rather than on the 'requeue' socket event, since this is also reached by
            // the automatic requeue paths in Lobby (e.g. when a matched opponent disconnects).
            if (!this.areGamesEnabled()) {
                logger.info(`GameServer: Refusing to requeue user ${user.getId()}, games are currently disabled`);
                socket.send('connection_error', this.getMaintenanceMessage());
                return;
            }

            if (!deck) {
                logger.error(`GameServer: Cannot requeue user ${user.getId()} - no deck provided`);
                socket.send('connection_error', 'Unable to requeue: deck not found');
                return;
            }

            const userLobbyMapEntry = this.userLobbyMap.get(user.getId());
            if (userLobbyMapEntry) {
                const lobbyId = userLobbyMapEntry.lobbyId;
                this.userLobbyMap.delete(user.getId());

                const lobby = this.lobbies.get(lobbyId);
                this.removeUserMaybeCleanupLobby(lobby, user.getId());
            }

            // add user to queue
            this.queue.addPlayer(format, { user, deck, socket, matchmakingPreference, searchStartedAt, preferencesPublishedAt });

            this.matchmakeAllQueuesAsync().catch((err) => logger.error('GameServer: Error matchmaking requeued user:', err));
        } catch (err) {
            logger.error('GameServer: Error in requeueUser:', err);
        }
    }

    private removeUserMaybeCleanupLobby(lobby: Lobby | null, userId: string) {
        lobby?.removeUser(userId);
        lobby?.removeSpectator(userId);
        // Check if lobby is empty
        if (lobby?.isEmpty()) {
            // Start the cleanup process
            lobby.cleanLobby();
            this.lobbies.delete(lobby.id);
        }
    }

    public removeLobby(lobby: Lobby, errorMessage?: string) {
        this.lobbies.delete(lobby.id);

        for (const user of lobby.users) {
            this.userLobbyMap.delete(user.id);
            user.socket?.send('connection_error', errorMessage);
        }

        lobby.cleanLobby();
    }

    /**
     * Releases every long-lived handle the server owns: recurring background tasks, the pending
     * matchmaking retry, all lobbies (and the timers they hold), the socket.io server and the HTTP
     * listener. Tests call this in teardown so the process is left with nothing keeping it alive.
     */
    public async shutdownAsync(): Promise<void> {
        try {
            await this.taskScope.cancelAsync();
        } finally {
            this.queue.shutdown();
            this.matchmakingRetryTask = undefined;

            for (const lobby of Array.from(this.lobbies.values())) {
                lobby.cleanLobby();
            }
            this.lobbies.clear();
            this.userLobbyMap.clear();

            this.loopDelayHistogram?.disable();

            await new Promise<void>((resolve) => this.io.close(() => resolve()));

            if (this.httpServer.listening) {
                await new Promise<void>((resolve) => this.httpServer.close(() => resolve()));
            }
        }
    }

    public onQueueSocketDisconnected(
        socket: Socket,
        player: QueuedPlayer
    ) {
        this.onSocketDisconnected(socket.socket, player.user.getId(), GameServer.MatchmakingDisconnectGraceSeconds, true);
    }

    /**
     * Removes `userId` from `lobby`, a quick lobby whose game has not started, which they left: by losing their
     * connection for longer than {@link MatchmakingDisconnectGraceSeconds}, or by not being back when its countdown
     * ended. They are held out of new games for a while, and the lobby is told, so that whoever is left goes back in the
     * queue ({@link Lobby.handleMatchmakingDisconnect}) once every such player has been removed.
     */
    public removePlayerWhoLeftMatch(lobby: Lobby, userId: string): void {
        logger.info(
            `GameServer: User ${userId} left matchmaking during countdown for lobby ${lobby.id}, setting 20s restriction for joining new game`,
            { userId, lobbyId: lobby.id }
        );
        this.userLobbyMap.delete(userId);
        this.playerMatchmakingDisconnectedTime.set(userId, this.scheduler.currentDate());
        lobby.removeUser(userId);
    }

    public handleIntentionalDisconnect(id: string, wasManualDisconnect: boolean, lobby?: Lobby) {
        this.queue.removePlayer(id, wasManualDisconnect ? 'Player disconnect' : 'Force disconnect');
        this.userLobbyMap.delete(id);
        this.removeUserMaybeCleanupLobby(lobby, id);
    }

    public onSocketDisconnected(
        socket: IOSocket<DefaultEventsMap, DefaultEventsMap, DefaultEventsMap, SocketData>,
        id: string,
        timeoutSeconds = 20,
        isMatchmaking = false
    ) {
        try {
            const lobbyEntry = this.userLobbyMap.get(id);
            let lobby = null;

            if (lobbyEntry) {
                const lobbyId = lobbyEntry.lobbyId;
                lobby = this.lobbies.get(lobbyId);
            } else if (!isMatchmaking) {
                return;
            }

            const wasManualDisconnect = !!socket?.data?.manualDisconnect;
            if (wasManualDisconnect) {
                this.handleIntentionalDisconnect(id, wasManualDisconnect, lobby);
                return;
            }

            lobby?.setUserDisconnected(id, socket.id);
            this.queue.disconnectPlayer(id, socket.id);

            const timeoutValue = timeoutSeconds * 1000;

            this.scheduler.setTimeout(() => {
                if (isMatchmaking && this.queue.isWaitingForReconnection(id, socket.id)) {
                    this.queue.removePlayer(id, `Timeout disconnect on socket id ${socket.id}`);
                }

                // Check if the user is still disconnected after the timer
                if (lobby?.isDisconnected(id, socket.id)) {
                    logger.info(`GameServer: User ${id} on socket id ${socket.id} is disconnected from lobby ${lobby.id} for more than ${timeoutSeconds}s, removing from lobby`, { userId: id, lobbyId: lobby.id });

                    if (isMatchmaking) {
                        this.removePlayerWhoLeftMatch(lobby, id);
                        lobby.handleMatchmakingDisconnect();
                    } else {
                        this.userLobbyMap.delete(id);
                        this.removeUserMaybeCleanupLobby(lobby, id);
                    }
                }
            }, timeoutValue, { message: 'GameServer: Error in disconnect timeout for onSocketDisconnected', metadata: { userId: id } });
        } catch (err) {
            logger.error('GameServer: Error in onSocketDisconnected:', err);
        }
    }

    /**
     * Records matchmaking info (opponent and game end time) for future matchmaking.
     * Called when a lobby ends or a player leaves, to prevent immediate rematches.
     */
    public recordExpiringMatchmakingEntry(player1Id: string, player2Id: string, endTimestamp: number): void {
        this.queue.setPreviousMatchEntry(player1Id, player2Id, endTimestamp);
    }

    private logCpuUsage(): void {
        try {
            const cpuUsageDiff = process.cpuUsage(this.lastCpuUsage);
            const nowTime = process.hrtime.bigint();
            const elapsedTimeNanos = Number(nowTime - this.lastCpuUsageTime);

            const elapsedUserNanos = cpuUsageDiff.user * 1000;
            const elapsedSystemNanos = cpuUsageDiff.system * 1000;

            const totalPercent = (((elapsedUserNanos + elapsedSystemNanos) / elapsedTimeNanos) * 100).toFixed(1);
            const userPercent = (((elapsedUserNanos) / elapsedTimeNanos) * 100).toFixed(1);
            const systemPercent = (((elapsedSystemNanos) / elapsedTimeNanos) * 100).toFixed(1);

            logger.info(`[CpuStats] Total Usage: ${totalPercent}% (User: ${userPercent}%, System: ${systemPercent}%) | System Cores: ${cpus().length}`);

            this.lastCpuUsageTime = nowTime;
            this.lastCpuUsage = process.cpuUsage();
        } catch (error) {
            logger.error(`Error logging cpu stats: ${error}`);
        }
    }

    private logHeapStats(): void {
        try {
            const heapStats = getHeapStatistics();
            const heapSpaceStats = getHeapSpaceStatistics();
            const usedHeapSizeInMB = (heapStats.used_heap_size / 1024 / 1024).toFixed(1);
            const totalHeapSizeInMB = (heapStats.total_heap_size / 1024 / 1024).toFixed(1);
            const heapSizeLimitInMB = (heapStats.heap_size_limit / 1024 / 1024).toFixed(1);
            const heapUsagePercent = ((heapStats.used_heap_size / heapStats.heap_size_limit) * 100).toFixed(1);
            const rssSizeInMB = (process.memoryUsage().rss / 1024 / 1024).toFixed(1);

            const newSpace = heapSpaceStats.find((s) => s.space_name === 'new_space');
            const newSpaceSizeMB = newSpace ? (newSpace.space_size / 1024 / 1024).toFixed(1) : 'N/A';

            const freeSystemMemoryInGB = (freemem() / 1024 / 1024 / 1024).toFixed(2);
            logger.info(`[HeapStats] Used: ${usedHeapSizeInMB}MB / ${totalHeapSizeInMB}MB (${heapUsagePercent}% of ${heapSizeLimitInMB}MB limit) | New space: ${newSpaceSizeMB}MB | Total physical usage: ${rssSizeInMB}MB | System free: ${freeSystemMemoryInGB}GB`);
        } catch (error) {
            logger.error(`Error logging heap stats: ${error}`);
        }
    }

    private logEventLoopStats(): void {
        try {
            const currentUtilization = performance.eventLoopUtilization();
            const deltaUtilization = performance.eventLoopUtilization(currentUtilization, this.lastLoopUtilization);

            const eventLoopPercent = deltaUtilization.utilization * 100;
            const loopDelayP50Ms = this.loopDelayHistogram.percentile(50) / 1e6;
            const loopDelayP90Ms = this.loopDelayHistogram.percentile(90) / 1e6;
            const loopDelayP99Ms = this.loopDelayHistogram.percentile(99) / 1e6;
            const loopDelayMaxMs = this.loopDelayHistogram.max / 1e6;

            // Log a standard human readable log
            logger.info(`[EventLoopStats] Event Loop Utilization: ${eventLoopPercent.toFixed(1)}% | Event Loop Duration (ms): P50: ${loopDelayP50Ms.toFixed(1)}, P90: ${loopDelayP90Ms.toFixed(1)}, P99: ${loopDelayP99Ms.toFixed(1)}, max: ${loopDelayMaxMs.toFixed(1)}`);

            // Log this again in EMF format for CloudWatch metrics capture
            jsonOnlyLogger.info(GameServerMetrics.eventLoopPerformance(eventLoopPercent, loopDelayP99Ms, loopDelayMaxMs));

            this.lastLoopUtilization = currentUtilization;
            this.loopDelayHistogram.reset();
        } catch (error) {
            logger.error(`Error logging event loop stats: ${error}`);
        }
    }

    private logPlayerStats(): void {
        try {
            const gameAndPlayerCounts = this.getGameAndPlayerCounts();
            const anonymousPlayerPercentage = gameAndPlayerCounts.playerCount > 0
                ? ((gameAndPlayerCounts.anonymousPlayerCount / gameAndPlayerCounts.playerCount) * 100).toFixed(1)
                : '0.0';
            const anonymousSpectatorPercentage = gameAndPlayerCounts.spectatorCount > 0
                ? ((gameAndPlayerCounts.anonymousSpectatorCount / gameAndPlayerCounts.spectatorCount) * 100).toFixed(1)
                : '0.0';

            // Log a standard human readable log
            logger.info(`[PlayerStats] ${gameAndPlayerCounts.totalUserCount} total users playing in ${gameAndPlayerCounts.totalGameCount} games | Player Count: ${gameAndPlayerCounts.playerCount} (${anonymousPlayerPercentage}% anon) | Spectator Count: ${gameAndPlayerCounts.spectatorCount} (${anonymousSpectatorPercentage}% anon)`);

            // Log this again in EMF format for CloudWatch custom metrics capture
            jsonOnlyLogger.info(GameServerMetrics.gameAndPlayerCount(gameAndPlayerCounts.spectatorCount, gameAndPlayerCounts.totalGameCount));
        } catch (error) {
            logger.error(`Error logging player stats: ${error}`);
        }
    }

    private logAndResetDailyActiveUsers(): void {
        const count = this.dailyActiveUserIds.size;
        logger.info(`[DAU] ${count} unique users in the last 24 hours`, { dailyActiveUserCount: count });
        this.dailyActiveUserIds.clear();
    }

    /**
     * Removes the lobbies of games nobody has done anything in for a long time. A lobby is normally removed once its
     * players leave, but one whose players never do (a tab left open, a cleanup that never ran) would otherwise stay
     * in the spectate list for good. Runs on the scheduler, whose guard logs anything this throws.
     */
    private removeStaleGames(): void {
        const now = this.scheduler.now();
        for (const lobby of Array.from(this.lobbies.values())) {
            if (!lobby.hasStartedGame()) {
                continue;
            }

            const inactiveMs = now - lobby.getLastActivity().getTime();
            if (inactiveMs >= GameServer.StaleGameInactivityMs) {
                logger.warn(`GameServer: removing lobby ${lobby.id}, its game had no player activity for ${Math.round(inactiveMs / 60000)} minutes`, { lobbyId: lobby.id });
                this.removeLobby(lobby, 'This game was closed because nobody played for a long time');
            }
        }
    }

    /**
     * Drops the expired stat-site tokens. Runs on the scheduler, whose guard logs anything this throws, so it does not
     * catch its own errors.
     */
    private cleanupInvalidTokens(): void {
        this.swuStatsTokenMapping = GameServer.validTokensOnly(this.swuStatsTokenMapping, (token) => this.swuStatsHandler.isTokenValid(token));
        this.swuBaseTokenMapping = GameServer.validTokensOnly(this.swuBaseTokenMapping, (token) => this.swuBaseHandler.isTokenValid(token));
    }

    /** The entries whose token is valid. An entry with no token (a refresh that failed stores null) is dropped. */
    private static validTokensOnly(tokens: Map<string, IToken>, isValid: (token: IToken) => boolean): Map<string, IToken> {
        return new Map(Array.from(tokens.entries()).filter(([, token]) => token != null && isValid(token)));
    }

    private setupGCMonitoring(): void {
        this.gcStats.intervalStartTime = Date.now();
        const gcObserver = new PerformanceObserver((list) => {
            try {
                for (const entry of list.getEntries()) {
                    this.gcStats.totalDuration += entry.duration;

                    if ((entry as unknown as GCPerformanceEntry).detail.kind === NodePerfConstants.NODE_PERFORMANCE_GC_MINOR) { // Scavenge (minor GC)
                        this.gcStats.scavengeCount++;
                        this.gcStats.scavengeDuration += entry.duration;
                        this.gcStats.maxScavengeDuration = Math.max(this.gcStats.maxScavengeDuration, entry.duration);
                    } else if ((entry as unknown as GCPerformanceEntry).detail.kind === NodePerfConstants.NODE_PERFORMANCE_GC_MAJOR) { // Mark-Sweep (major GC)
                        this.gcStats.markSweepCount++;
                        this.gcStats.markSweepDuration += entry.duration;
                        this.gcStats.maxMarkSweepDuration = Math.max(this.gcStats.maxMarkSweepDuration, entry.duration);
                    } else if ((entry as unknown as GCPerformanceEntry).detail.kind === NodePerfConstants.NODE_PERFORMANCE_GC_INCREMENTAL) { // Incremental GC
                        this.gcStats.incrementalCount++;
                        this.gcStats.incrementalDuration += entry.duration;
                        this.gcStats.maxIncrementalDuration = Math.max(this.gcStats.maxIncrementalDuration, entry.duration);
                    } else if ((entry as unknown as GCPerformanceEntry).detail.kind === NodePerfConstants.NODE_PERFORMANCE_GC_WEAKCB) { // Weak callback GC
                        this.gcStats.weakCallbackCount++;
                        this.gcStats.weakCallbackDuration += entry.duration;
                        this.gcStats.maxWeakCallbackDuration = Math.max(this.gcStats.maxWeakCallbackDuration, entry.duration);
                    }
                }
            } catch (error) {
                logger.error(`Error capturing GC stats from PerformanceObserver: ${error}`);
            }
        });
        gcObserver.observe({ entryTypes: ['gc'] });
    }

    private logGCStats(): void {
        try {
            const intervalDuration = Date.now() - this.gcStats.intervalStartTime;
            const scavengeAvg = this.gcStats.scavengeCount > 0 ? this.gcStats.scavengeDuration / this.gcStats.scavengeCount : 0;
            const markSweepAvg = this.gcStats.markSweepCount > 0 ? this.gcStats.markSweepDuration / this.gcStats.markSweepCount : 0;
            const incrementalAvg = this.gcStats.incrementalCount > 0 ? this.gcStats.incrementalDuration / this.gcStats.incrementalCount : 0;
            const weakCallbackAvg = this.gcStats.weakCallbackCount > 0 ? this.gcStats.weakCallbackDuration / this.gcStats.weakCallbackCount : 0;

            logger.info(
                `[GCStats] Duration: ${(intervalDuration / 1000).toFixed(1)}s | Total GC time: ${this.gcStats.totalDuration.toFixed(1)}ms | ` +
                `Minor: ${this.gcStats.scavengeCount} (total ${this.gcStats.scavengeDuration.toFixed(1)}ms, avg: ${scavengeAvg.toFixed(1)}ms, max: ${this.gcStats.maxScavengeDuration.toFixed(1)}ms) | ` +
                `Major: ${this.gcStats.markSweepCount} (total ${this.gcStats.markSweepDuration.toFixed(1)}ms, avg: ${markSweepAvg.toFixed(1)}ms, max: ${this.gcStats.maxMarkSweepDuration.toFixed(1)}ms) | ` +
                `Incremental: ${this.gcStats.incrementalCount} (total ${this.gcStats.incrementalDuration.toFixed(1)}ms, avg: ${incrementalAvg.toFixed(1)}ms, max: ${this.gcStats.maxIncrementalDuration.toFixed(1)}ms) | ` +
                `WeakCB: ${this.gcStats.weakCallbackCount} (total ${this.gcStats.weakCallbackDuration.toFixed(1)}ms, avg: ${weakCallbackAvg.toFixed(1)}ms, max: ${this.gcStats.maxWeakCallbackDuration.toFixed(1)}ms)`
            );

            // Log this again in EMF format for CloudWatch custom metrics capture
            const totalCount = this.gcStats.scavengeCount + this.gcStats.markSweepCount + this.gcStats.incrementalCount + this.gcStats.weakCallbackCount;
            const maxDuration = Math.max(this.gcStats.maxScavengeDuration, this.gcStats.maxMarkSweepDuration, this.gcStats.maxIncrementalDuration, this.gcStats.maxWeakCallbackDuration);
            jsonOnlyLogger.info(GameServerMetrics.gcPerformance(this.gcStats.totalDuration, totalCount, maxDuration));

            // Reset stats for next interval
            this.gcStats = {
                totalDuration: 0,
                scavengeCount: 0,
                scavengeDuration: 0,
                maxScavengeDuration: 0,
                markSweepCount: 0,
                markSweepDuration: 0,
                maxMarkSweepDuration: 0,
                incrementalCount: 0,
                incrementalDuration: 0,
                maxIncrementalDuration: 0,
                weakCallbackCount: 0,
                weakCallbackDuration: 0,
                maxWeakCallbackDuration: 0,
                intervalStartTime: Date.now()
            };
        } catch (error) {
            logger.error(`Error logging GC stats: ${error}`);
        }
    }

    private async startCpuProfilingDump(durationSeconds: number): Promise<void> {
        try {
            const profiler = RuntimeProfiler.getInstance();
            logger.info(`[GameServer] Starting CPU profiling test for ${durationSeconds} seconds...`);

            const started = await profiler.startCPU();
            if (!started) {
                logger.warn('[GameServer] CPU profiling is already active, cannot start new session');
                return;
            }

            // Stop profiling after specified duration
            setTimeout(async () => {
                await this.stopAndUploadProfile('cpu', 'gameserver-cpu', 'CPU profiling test completed');
            }, durationSeconds * 1000);
        } catch (error) {
            logger.error(`[GameServer] Error starting CPU profiling test: ${error}`);
        }
    }

    private async startAllocProfilingDump(durationSeconds: number): Promise<void> {
        try {
            const profiler = RuntimeProfiler.getInstance();
            logger.info(`[GameServer] Starting allocation profiling test for ${durationSeconds} seconds...`);

            const started = await profiler.startAllocSampling(1024 * 64); // 64KB sampling interval
            if (!started) {
                logger.warn('[GameServer] Heap profiling is already active, cannot start new session');
                return;
            }

            // Stop profiling after specified duration
            setTimeout(async () => {
                await this.stopAndUploadProfile('heap', 'gameserver-heap', 'Allocation profiling test completed');
            }, durationSeconds * 1000);
        } catch (error) {
            logger.error(`[GameServer] Error starting allocation profiling test: ${error}`);
        }
    }

    private async stopAndUploadProfile(type: 'cpu' | 'heap', label: string, completionMessage: string): Promise<{ stopped: boolean }> {
        const profiler = RuntimeProfiler.getInstance();
        let stopped = false;

        try {
            const result = type === 'cpu'
                ? await profiler.stopCPUAsBuffer(label)
                : await profiler.stopAllocSamplingAsBuffer(label);

            if (result) {
                logger.info(`[GameServer] ${completionMessage}. Uploading ${result.filename} to S3...`);
                const isDevMode = env.environment === 'development';
                await profiler.uploadProfileToS3(result.buffer, result.filename, isDevMode);
                logger.info(`[GameServer] ${type.toUpperCase()} profile uploaded successfully: ${result.filename}`);
                stopped = true;
            } else {
                logger.warn(`[GameServer] ${completionMessage} but no profile data was generated`);
            }
        } catch (error) {
            logger.error(`[GameServer] Error stopping ${type.toUpperCase()} profiling: ${error}`);
        }

        return { stopped };
    }

    private async stopAllActiveProfiles(): Promise<{ stopped: boolean }> {
        const cpuResult = await this.stopAndUploadProfile('cpu', 'gameserver-cpu-forced', 'Force stopped CPU profiling');
        const heapResult = await this.stopAndUploadProfile('heap', 'gameserver-heap-forced', 'Force stopped heap profiling');

        // Return true if at least one profiling session was stopped
        return { stopped: cpuResult.stopped || heapResult.stopped };
    }
}
