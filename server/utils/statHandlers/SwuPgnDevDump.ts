import fs from 'fs';
import path from 'path';
import type { Game } from '../../game/core/Game';
import type { SwuPgnFileView } from '../../game/core/swupgn/SwuPgnWriter';
import { logger } from '../../logger';
import { buildSwuPgnDelivery } from './SwuPgnDelivery';

/** The one site a delivery is agreed with; the dumped delivery bodies are built for it. */
const deliverySite = 'swuforge.com';

const fileViews: readonly { view: SwuPgnFileView; name: string }[] = [
    { view: 'full', name: 'full' },
    { view: 1, name: 'p1' },
    { view: 2, name: 'p2' },
    { view: 'public', name: 'public' },
];

/**
 * The folder a development server writes each finished game's SWU-PGN files to, or undefined. Only a server run with
 * `ENVIRONMENT=development` and `SWUPGN_DEV_DUMP_DIR` set has one: a `full` file holds both hands, so no other server
 * may leave one on disk. Read when a game ends, not at startup, so a test server can set it.
 */
export function swuPgnDevDumpDir(): string | undefined {
    return process.env.ENVIRONMENT === 'development' ? process.env.SWUPGN_DEV_DUMP_DIR || undefined : undefined;
}

/**
 * Writes a finished game's files to `dir`, for trying the format out by hand: every view of the file
 * (`<game id>-full.swupgn`, `-p1`, `-p2`, `-public`) and the body of each seat's delivery (`<game id>-delivery-p1.json`,
 * `-p2`). A game that ends again after an undo overwrites its files. A failure is logged and never reaches the game.
 */
export function writeSwuPgnDevDump(game: Game, dir: string): void {
    const writer = game.swuPgnWriter;
    if (!writer) {
        return;
    }
    try {
        fs.mkdirSync(dir, { recursive: true });
        for (const { view, name } of fileViews) {
            fs.writeFileSync(path.join(dir, `${game.id}-${name}.swupgn`), writer.fileFor(view));
        }
        for (const player of game.getPlayers()) {
            const delivery = buildSwuPgnDelivery(game, player, deliverySite);
            fs.writeFileSync(path.join(dir, `${game.id}-delivery-p${delivery.seat}.json`), JSON.stringify(delivery));
        }
        logger.info(`SWU-PGN: wrote the files of game ${game.id} to ${dir}`);
    } catch (error) {
        logger.error(`SWU-PGN: could not write the files of game ${game.id} to ${dir}`, { error: { message: error.message, stack: error.stack } });
    }
}
