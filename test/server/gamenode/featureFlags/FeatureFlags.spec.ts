import { GameServer } from '../../../../server/gamenode/GameServer';
import { ServerRole } from '../../../../server/services/DynamoDBInterfaces';
import type { FeatureFlagDefinitions } from '../../../../server/utils/featureFlags/FeatureFlags';
import type { FakeDynamoDbService } from '../../../helpers/server/FakeDynamoDbService';
import type { RoleHolder } from '../../../helpers/server/RoleHolders';
import { roleHolders, seedRoleHolders } from '../../../helpers/server/RoleHolders';
import { serverIntegration } from '../../../helpers/server/ServerIntegrationHelper';
import type { IServerTestOptions } from '../../../helpers/server/ServerTestHarness';
import type { ServerTestHarness } from '../../../helpers/server/ServerTestHarness';
import type { TestClient } from '../../../helpers/server/TestClient';

/** The flag these specs work with. They define their own, so they need nothing from the flags production has. */
const testFlag = 'testFlag';

/** A flag the client is never told about. */
const serverOnlyFlag = 'serverOnlyFlag';

const testFlagDefinitions: FeatureFlagDefinitions<typeof testFlag | typeof serverOnlyFlag> = {
    [testFlag]: {
        description: 'A flag only these specs define',
        defaultEnabled: false,
        exposeToClient: true,
    },
    [serverOnlyFlag]: {
        description: 'A flag only the server reads',
        defaultEnabled: false,
        exposeToClient: false,
    },
};

const oneMinuteMs = 60 * 1000;

/** How long the server waits between re-reading the flags, which is production's own setting. */
const flagRefreshIntervalMs = GameServer.ServerCacheRefreshMinutes * oneMinuteMs;

/** A server that knows the test flags, over `database`. */
function withTestFlags(database: IServerTestOptions['database']): IServerTestOptions {
    return { database, featureFlags: testFlagDefinitions };
}

async function clientFlagsAsync(client: TestClient): Promise<Record<string, boolean>> {
    const response = await client.requestAsync('post', '/api/get-user');
    expect(response.status).toBe(200);
    return response.body.user.featureFlags;
}

/** Whether the client is told the test flag is on for it. */
async function isTestFlagOnForAsync(client: TestClient): Promise<boolean> {
    return (await clientFlagsAsync(client))[testFlag];
}

/**
 * Feature flags: who an admin turns each one on for, and what the client is told. The flags are the specs' own
 * (`testFlag`, `serverOnlyFlag`), given to the server in place of production's, so these keep working whichever
 * flags production defines, none included.
 */
describe('Feature flags', function () {
    const roles = seedRoleHolders();

    async function setFlagAsync(harness: ServerTestHarness, body: Record<string, unknown>) {
        const admin = harness.createAccountClient(roles.accounts.admin);
        const response = await admin.requestAsync('post', `/api/mod/feature-flags/${testFlag}`, body);
        expect(response.status).toBe(200);
    }

    describe('that no admin has set yet', function () {
        serverIntegration(function (contextRef) {
            it('are off for everyone', async function () {
                const { harness } = contextRef;

                expect(await isTestFlagOnForAsync(harness.createAccountClient(roles.accounts.nobody))).toBeFalse();
                expect(await isTestFlagOnForAsync(harness.createAccountClient(roles.accounts.admin))).toBeFalse();
                expect(await isTestFlagOnForAsync(harness.createClient())).toBeFalse();
            });

            it('are reported to the client only if their definition exposes them', async function () {
                const { harness } = contextRef;

                expect(await clientFlagsAsync(harness.createAccountClient(roles.accounts.nobody))).toEqual({ [testFlag]: false });
                expect(await clientFlagsAsync(harness.createClient())).toEqual({ [testFlag]: false });
            });
        }, withTestFlags(roles.seed));
    });

    describe('turned on for a role', function () {
        // the developer check, which an admin also passes
        const allowed: Record<RoleHolder, boolean> = { nobody: false, contributor: false, developer: true, moderator: false, admin: true };

        serverIntegration(function (contextRef) {
            for (const holder of roleHolders) {
                it(`are ${allowed[holder] ? 'on' : 'off'} for ${holder === 'nobody' ? 'a signed-in caller with no role' : `the ${holder}`}`, async function () {
                    const { harness } = contextRef;
                    await setFlagAsync(harness, { roles: [ServerRole.Developer] });

                    expect(await isTestFlagOnForAsync(harness.createAccountClient(roles.accounts[holder]))).toBe(allowed[holder]);
                });
            }
        }, withTestFlags(roles.seed));
    });

    describe('turned on for named users', function () {
        serverIntegration(function (contextRef) {
            it('are on for those users and nobody else', async function () {
                const { harness } = contextRef;
                await setFlagAsync(harness, { userIds: [roles.accounts.nobody.id] });

                expect(await isTestFlagOnForAsync(harness.createAccountClient(roles.accounts.nobody))).toBeTrue();
                expect(await isTestFlagOnForAsync(harness.createAccountClient(roles.accounts.contributor))).toBeFalse();
            });

            it('never match an anonymous caller, whose id the browser makes up', async function () {
                const { harness } = contextRef;
                const anonymous = harness.createClient();
                await setFlagAsync(harness, { userIds: [anonymous.id] });

                expect(await isTestFlagOnForAsync(anonymous)).toBeFalse();
            });
        }, withTestFlags(roles.seed));
    });

    describe('that are enabled', function () {
        serverIntegration(function (contextRef) {
            it('are on for everyone, anonymous callers included', async function () {
                const { harness } = contextRef;
                await setFlagAsync(harness, { enabled: true });

                expect(await isTestFlagOnForAsync(harness.createClient())).toBeTrue();
                expect(await isTestFlagOnForAsync(harness.createAccountClient(roles.accounts.nobody))).toBeTrue();
            });

            it('are on only for their audience again once disabled', async function () {
                const { harness } = contextRef;
                await setFlagAsync(harness, { enabled: true, userIds: [roles.accounts.nobody.id] });
                await setFlagAsync(harness, { enabled: false });

                expect(await isTestFlagOnForAsync(harness.createAccountClient(roles.accounts.nobody))).toBeTrue();
                expect(await isTestFlagOnForAsync(harness.createAccountClient(roles.accounts.contributor))).toBeFalse();
            });
        }, withTestFlags(roles.seed));
    });

    describe('stored before the server starts', function () {
        serverIntegration(function (contextRef) {
            it('are read at startup', async function () {
                const { harness } = contextRef;

                expect(await isTestFlagOnForAsync(harness.createAccountClient(roles.accounts.nobody))).toBeTrue();
            });

            it('are listed only if the code still defines them', async function () {
                const response = await contextRef.harness.createAccountClient(roles.accounts.admin).requestAsync('get', '/api/mod/feature-flags');

                expect(response.status).toBe(200);
                expect(response.body.flags.map((flag: { flag: string }) => flag.flag)).toEqual([testFlag, serverOnlyFlag]);
            });
        }, withTestFlags((db: FakeDynamoDbService) => {
            roles.seed(db);
            db.seedFeatureFlag({ flag: testFlag, userIds: [roles.accounts.nobody.id] });
            db.seedFeatureFlag({ flag: 'retiredFlag', enabled: true });
        }));
    });

    // The server reads the flags at startup and then at a fixed interval, so a change written to the database by
    // anything other than this server's admin route (another server, a script) takes effect at the next refresh.
    describe('changed in the database by something other than this server', function () {
        serverIntegration(function (contextRef) {
            it('are not noticed until the flags are next refreshed', async function () {
                const { harness } = contextRef;
                const client = harness.createAccountClient(roles.accounts.nobody);
                harness.db.seedFeatureFlag({ flag: testFlag, userIds: [roles.accounts.nobody.id] });

                const before = await isTestFlagOnForAsync(client);
                await harness.clock.advanceAsync(flagRefreshIntervalMs - oneMinuteMs);
                const justBefore = await isTestFlagOnForAsync(client);
                await harness.clock.advanceAsync(oneMinuteMs);
                const after = await isTestFlagOnForAsync(client);

                expect([before, justBefore, after]).toEqual([false, false, true]);
            });
        }, withTestFlags(roles.seed));
    });

    describe('in the admin panel', function () {
        serverIntegration(function (contextRef) {
            it('are listed with their definition and their default state', async function () {
                const response = await contextRef.harness.createAccountClient(roles.accounts.admin).requestAsync('get', '/api/mod/feature-flags');

                expect(response.status).toBe(200);
                expect(response.body.flags).toEqual([
                    {
                        flag: testFlag,
                        description: 'A flag only these specs define',
                        defaultEnabled: false,
                        exposeToClient: true,
                        enabled: false,
                        roles: [],
                        userIds: [],
                        users: [],
                    },
                    {
                        flag: serverOnlyFlag,
                        description: 'A flag only the server reads',
                        defaultEnabled: false,
                        exposeToClient: false,
                        enabled: false,
                        roles: [],
                        userIds: [],
                        users: [],
                    },
                ]);
            });

            it('name the users a flag is on for, so the panel needs no lookups', async function () {
                const { harness } = contextRef;
                const admin = harness.createAccountClient(roles.accounts.admin);
                const deletedAccountId = 'b0b2f6a4-0000-4000-8000-000000000000';
                const expectedUsers = [
                    { id: roles.accounts.nobody.id, username: roles.accounts.nobody.username },
                    { id: deletedAccountId, username: null },
                ];

                const change = await admin.requestAsync('post', `/api/mod/feature-flags/${testFlag}`, {
                    userIds: [roles.accounts.nobody.id, deletedAccountId]
                });
                const list = await admin.requestAsync('get', '/api/mod/feature-flags');

                expect(change.status).toBe(200);
                expect(change.body.flag.users).toEqual(expectedUsers);
                expect(list.body.flags[0].users).toEqual(expectedUsers);
            });

            it('record who changed a flag and keep the fields a change leaves out', async function () {
                const { harness } = contextRef;
                const admin = harness.createAccountClient(roles.accounts.admin);
                await admin.requestAsync('post', `/api/mod/feature-flags/${testFlag}`, { roles: [ServerRole.Developer] });

                const response = await admin.requestAsync('post', `/api/mod/feature-flags/${testFlag}`, { enabled: true });

                expect(response.status).toBe(200);
                expect(response.body.flag).toEqual(jasmine.objectContaining({
                    enabled: true,
                    roles: [ServerRole.Developer],
                    updatedBy: roles.accounts.admin.username,
                }));
                expect(harness.db.featureFlags.get(testFlag)).toEqual(jasmine.objectContaining({ enabled: true, roles: [ServerRole.Developer] }));
            });

            it('refuse a flag the code does not define', async function () {
                const response = await contextRef.harness.createAccountClient(roles.accounts.admin).requestAsync('post', '/api/mod/feature-flags/notAFlag', { enabled: true });

                expect(response.status).toBe(404);
                expect(response.body).toEqual({ success: false, message: 'Unknown feature flag \'notAFlag\'' });
            });

            it('refuse a change that sets nothing, or names a role that does not exist', async function () {
                const admin = contextRef.harness.createAccountClient(roles.accounts.admin);
                const path = `/api/mod/feature-flags/${testFlag}`;

                const empty = await admin.requestAsync('post', path, {});
                const badRole = await admin.requestAsync('post', path, { roles: ['superuser'] });

                expect(empty.status).toBe(400);
                expect(badRole.status).toBe(400);
                expect(contextRef.harness.db.featureFlags.size).toBe(0);
            });

            it('are not open to a moderator', async function () {
                const moderator = contextRef.harness.createAccountClient(roles.accounts.moderator);

                const response = await moderator.requestAsync('post', `/api/mod/feature-flags/${testFlag}`, { enabled: true });

                expect(response.status).toBe(403);
                expect(response.body).toEqual({ success: false, message: 'Admin privileges required' });
                expect(contextRef.harness.db.featureFlags.size).toBe(0);
            });
        }, withTestFlags(roles.seed));
    });

    describe('on a local dev box without a database', function () {
        serverIntegration(function (contextRef) {
            it('are all on, so everything behind a flag can be reached', async function () {
                expect(await clientFlagsAsync(contextRef.harness.createClient())).toEqual({ [testFlag]: true });
            });

            // nobody can sign in without a database, so the admin routes refuse the caller before reaching their own
            // no-database answer
            it('cannot be listed or changed, since nobody can sign in as an admin', async function () {
                const client = contextRef.harness.createClient();

                const list = await client.requestAsync('get', '/api/mod/feature-flags');
                const change = await client.requestAsync('post', `/api/mod/feature-flags/${testFlag}`, { enabled: false });

                const refused = { success: false, message: 'Authentication required' };
                expect([list.status, change.status]).toEqual([401, 401]);
                expect([list.body, change.body]).toEqual([refused, refused]);
            });
        }, withTestFlags(false));
    });
});
