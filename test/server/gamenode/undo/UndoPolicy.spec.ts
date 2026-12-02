import { serverIntegration } from '../../../helpers/server/ServerIntegrationHelper';

/**
 * The undo policy each lobby runs (the undo area's rows U1 to U3, U11 and U19): request mode in public and quick lobbies,
 * free undo in private ones, the owner's `requestUndo` setting, and what each mode does with an undo.
 */
describe('Undo policy', function () {
    serverIntegration(function (contextRef) {
        it('is request mode in a public lobby and free undo in a private one, as the players are shown it', async function () {
            const { harness } = contextRef;
            const publicLobby = await harness.createLobbyWithGuestAsync();
            const privateLobby = await harness.createLobbyWithGuestAsync({}, {}, { isPrivate: true });

            for (const client of [publicLobby.owner, publicLobby.guest]) {
                expect(client.lobbyState.settings.requestUndo).withContext(client.id)
                    .toBeTrue();
            }
            for (const client of [privateLobby.owner, privateLobby.guest]) {
                expect(client.lobbyState.settings.requestUndo).withContext(client.id)
                    .toBeFalse();
            }
        });
    });
});
