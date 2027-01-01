import { PlayerReportType } from '../../../../server/game/Interfaces';
import { seedRoleHolders } from '../../../helpers/server/RoleHolders';
import { serverIntegration } from '../../../helpers/server/ServerIntegrationHelper';
import type { ServerTestHarness } from '../../../helpers/server/ServerTestHarness';

/**
 * A player reported more than once: the ticket points out the other open reports against them, and the report list
 * counts them, so the reports are handled together.
 */
describe('Related open player reports', function () {
    const roles = seedRoleHolders();

    /** Files a report from a quick game between two new players and returns its id */
    async function fileReportAsync(harness: ServerTestHarness, reporterName: string, reportedName: string): Promise<string> {
        const { first: reporter } = await harness.startQuickGameAsync(
            harness.createAccountClient(harness.db.seedAccount({ username: reporterName })),
            harness.createAccountClient(harness.db.seedAccount({ username: reportedName }))
        );
        await reporter.sendLobbyMessageAsync('submitReport', 'playerReport', { description: 'insulted me' }, PlayerReportType.ChatHarrasment);
        expect(reporter.receivedEvents('playerReportResult').map((e) => e.args[0].success)).toEqual([true]);

        const ids = [...harness.db.playerReports.keys()];
        return ids[ids.length - 1];
    }

    serverIntegration(function (contextRef) {
        it('shows other open reports against the same player on the ticket and counts them in the list', async function () {
            const { harness } = contextRef;
            const moderator = harness.createAccountClient(roles.accounts.moderator);
            const firstId = await fileReportAsync(harness, 'FirstReporter', 'RudePlayer');
            const firstReport = harness.db.playerReports.get(firstId).report;
            const secondId = await fileReportAsync(harness, 'SecondReporter', 'OtherPlayer');
            // The second report is against the same account as the first, as if RudePlayer had been reported again
            harness.db.playerReports.get(secondId).report = {
                ...harness.db.playerReports.get(secondId).report,
                reportedPlayerId: firstReport.reportedPlayerId,
                reportedPlayerUsername: firstReport.reportedPlayerUsername,
            };

            const detail = await moderator.requestAsync('get', `/api/mod/reports/${firstId}`);
            expect(detail.body.relatedOpenReports).toEqual({
                total: 1,
                reports: [jasmine.objectContaining({ id: secondId, reporterUsername: 'SecondReporter', sameLobby: false })],
            });

            const list = await moderator.requestAsync('get', '/api/mod/reports?status=Open');
            expect(list.body.openReportCountByReportedPlayer).toEqual({ [firstReport.reportedPlayerId]: 2 });
        });
    }, { database: roles.seed, clockStart: new Date('2026-11-02T12:00:00.000Z') });
});
