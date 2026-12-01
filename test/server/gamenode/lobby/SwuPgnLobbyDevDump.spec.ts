import fs from 'fs';
import os from 'os';
import path from 'path';
import { parse } from '@swupgn/format';
import { validate } from '@swupgn/format/validate';
import { serverIntegration } from '../../../helpers/server/ServerIntegrationHelper';

/**
 * A development server with `SWUPGN_DEV_DUMP_DIR` set writes each finished game's SWU-PGN files to that folder, so the
 * format can be tried out by hand. The files reach no client, so these specs read the folder.
 */
describe('SWU-PGN dev dump of a lobby game', function () {
    const dumpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'forceteki-swupgn-dump-'));

    function dumpedFiles(): string[] {
        return fs.readdirSync(dumpDir).sort();
    }

    afterEach(function () {
        for (const name of dumpedFiles()) {
            fs.rmSync(path.join(dumpDir, name));
        }
    });

    afterAll(function () {
        fs.rmSync(dumpDir, { recursive: true, force: true });
    });

    describe('on a development server', function () {
        serverIntegration(function (contextRef) {
            it('writes every view of a finished game and each seat\'s delivery', async function () {
                const { harness } = contextRef;
                const { guest } = await harness.startLiveGameAsync();
                expect(dumpedFiles()).withContext('before the game ends')
                    .toEqual([]);

                await guest.concedeAsync();

                const names = dumpedFiles();
                const gameId = names[0].slice(0, names[0].indexOf('-delivery-p1.json'));
                expect(names).toEqual([
                    'delivery-p1.json', 'delivery-p2.json', 'full.swupgn', 'p1.swupgn', 'p2.swupgn', 'public.swupgn'
                ].map((name) => `${gameId}-${name}`));

                const read = (name: string) => fs.readFileSync(path.join(dumpDir, `${gameId}-${name}`), 'utf8');
                const visibilities = { full: 'full', p1: 'perspective:1', p2: 'perspective:2', public: 'public' };
                for (const [name, visibility] of Object.entries(visibilities)) {
                    const text = read(`${name}.swupgn`);
                    expect(validate(text).level).withContext(`${name}.swupgn`)
                        .toBe('valid');
                    const header = parse(text).header;
                    expect(header.Visibility).toBe(visibility);
                    expect(header.Reason).withContext(`${name}.swupgn records how the game ended`)
                        .toBe('Concession');
                }
                for (const seat of [1, 2]) {
                    const delivery = JSON.parse(read(`delivery-p${seat}.json`));
                    expect(delivery.seat).toBe(seat);
                    expect(delivery.pgn).toBe(read(`p${seat}.swupgn`));
                }
            });
        }, { env: { SWUPGN_DEV_DUMP_DIR: dumpDir } });
    });

    describe('on any other server', function () {
        serverIntegration(function (contextRef) {
            it('writes nothing, whatever the folder setting: a full file holds both hands', async function () {
                const { harness } = contextRef;
                const { guest } = await harness.startLiveGameAsync();
                await guest.concedeAsync();

                expect(dumpedFiles()).toEqual([]);
            });
        }, { env: { SWUPGN_DEV_DUMP_DIR: dumpDir, ENVIRONMENT: 'production' } });
    });
});
