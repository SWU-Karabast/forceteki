import { promises as fs } from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import sharp from 'sharp';
import type { CardImageLocale } from '../../../../../server/utils/cardImages/CardImageKeys';
import type { CardImagesExitCode } from '../../../../../server/scripts/cardImages/CardImagesOptions';
import { defaultSourceHttpSettings } from '../../../../../server/scripts/cardImages/CardImagesOptions';
import { runCardImagesAsync } from '../../../../../server/scripts/cardImages/cli';
import { FfgClient } from '../../../../../server/scripts/cardImages/sources/FfgClient';
import { SourceHttp } from '../../../../../server/scripts/cardImages/sources/SourceHttp';
import { SwudbClient } from '../../../../../server/scripts/cardImages/sources/SwudbClient';
import type { IStageDependencies } from '../../../../../server/scripts/cardImages/stages/StageDependencies';
import type { ICardImageStore } from '../../../../../server/scripts/cardImages/storage/ICardImageStore';
import { LocalWorkdir } from '../../../../../server/scripts/cardImages/workdir/LocalWorkdir';
import { InMemoryCardImageStore } from '../../../../helpers/cardImages/InMemoryCardImageStore';
import { FakeHttpClient } from '../../../../helpers/server/FakeHttpClient';
import { TestScheduler } from '../../../../helpers/server/TestScheduler';
import { testPattern } from '../processing/TestPattern';

export const swudbImageRoot = 'https://swudb.com/images';
const swudbApiRoot = 'https://swudb.com/api/card';

/** A card as swudb's `getSetInfo` lists it, for {@link StageTestBed.serveSwudbSetInfo}. */
export interface ITestPrinting {
    number: number;
    name: string;

    /** The card has a second face, served at `NNN-portrait.png`. */
    back?: boolean;
    frontLandscape?: boolean;
    backLandscape?: boolean;
}

/** A card in FFG's index, for {@link StageTestBed.serveFfgIndex}. */
export interface ITestFfgCard {
    cardNumber: number;
    front: string;
    back?: string;
}

/**
 * A small portrait card image (60 x 84) or landscape one (84 x 60) whose pixels depend on `k`, so
 * different cards have different images. Real card art is never used in specs.
 */
export function cardPngAsync(k: number, landscape = false): Promise<Buffer> {
    const [width, height] = landscape ? [84, 60] : [60, 84];
    return sharp(testPattern(width, height, k), { raw: { width, height, channels: 3 } }).png()
        .toBuffer();
}

/**
 * Runs the card-image tool's `run` command in-process against fakes: a temporary working folder,
 * swudb and FFG answered by a {@link FakeHttpClient} (anything not served answers 404), and an
 * in-memory S3.
 */
export class StageTestBed {
    public readonly http = new FakeHttpClient();
    public readonly store = new InMemoryCardImageStore();
    public readonly root: string;
    public readonly workdir: LocalWorkdir;

    /** The run's output lines. */
    public output: string[] = [];

    /** How many requests to swudb and FFG had been made when the run first asked for the store, or `null` if it never did. */
    public requestsBeforeStore: number | null = null;

    /** Replaces the store the run uses, to make S3 fail. */
    public storeOverride: ICardImageStore | null = null;

    private constructor(root: string) {
        this.root = root;
        this.workdir = new LocalWorkdir(root);
        this.http.setDefaultResponse({ status: 404, rawBody: '' });
    }

    public static async createAsync(): Promise<StageTestBed> {
        return new StageTestBed(await fs.mkdtemp(path.join(os.tmpdir(), 'card-images-stages-')));
    }

    public disposeAsync(): Promise<void> {
        return fs.rm(this.root, { recursive: true, force: true });
    }

    /** Runs `run` with the given options, writing to this bed's bucket and working folder. */
    public runAsync(...argv: string[]): Promise<CardImagesExitCode> {
        this.output = [];
        this.requestsBeforeStore = null;
        return runCardImagesAsync(['run', '--bucket', this.store.bucket, '--workdir', this.root, ...argv], (line) => this.output.push(line), () => this.dependencies());
    }

    /** The run's output as one string. */
    public get log(): string {
        return this.output.join('\n');
    }

    /** The URLs requested from swudb and FFG, in order. */
    public get requestedUrls(): string[] {
        return this.http.requests.map((request) => request.url);
    }

    /** The keys written to the store (by upload or copy), in order. */
    public get writtenKeys(): string[] {
        return this.store.requests.filter((request) => request.operation === 'put' || request.operation === 'copy').map((request) => request.key);
    }

    public serveSwudbSets(...sets: { code: string; cardCount: number | null }[]): void {
        this.http.setResponse(`${swudbApiRoot}/getAllSets`, {
            body: sets.map((set) => ({ expansionAbbreviation: set.code, expansionName: set.code, cardCount: set.cardCount, previewedCount: 0, children: [] })),
        });
    }

    /** Serves `getSetInfo` for one set; pass several sets' lists to answer a run's calls in order. */
    public serveSwudbSetInfo(...sets: { setCode: string; printings: ITestPrinting[] }[]): void {
        this.http.setResponse(`${swudbApiRoot}/getSetInfo`, ...sets.map(({ setCode, printings }) => ({
            body: {
                expansionAbbreviation: setCode,
                printingGroups: [{
                    header: 'Normal',
                    printings: printings.map((printing) => {
                        const stem = String(printing.number).padStart(3, '0');
                        return {
                            cardName: printing.name,
                            cardNumber: stem,
                            frontImagePath: `/cards/${setCode}/${stem}.png`,
                            backImagePath: printing.back ? `/cards/${setCode}/${stem}-portrait.png` : '',
                            isFrontPortrait: !printing.frontLandscape,
                            isBackPortrait: printing.back ? !printing.backLandscape : false,
                        };
                    }),
                }],
            },
        })));
    }

    /** Serves an image at a path under swudb's image root, such as `/cards/SKY/001.png`. */
    public serveSwudbImage(imagePath: string, image: Buffer, etag?: string): void {
        this.serveImage(swudbImageRoot + imagePath, image, etag);
    }

    public serveImage(url: string, image: Buffer, etag?: string): void {
        this.http.setResponse(url, { rawBody: image, headers: { 'Content-Type': 'image/png', ...(etag ? { ETag: etag } : {}) } });
    }

    /** Serves one page of FFG's index of a set in a locale. */
    public serveFfgIndex(setCode: string, locale: CardImageLocale, cards: ITestFfgCard[]): void {
        const art = (url: string | undefined) => (url ? { data: { attributes: { url } } } : { data: null });
        this.http.setResponse(`filters[expansion][code]=${setCode}&locale=${locale}&`, {
            body: {
                data: cards.map((card) => ({
                    attributes: {
                        cardNumber: card.cardNumber,
                        variantOf: { data: null },
                        type: { data: { attributes: { value: 'Unit' } } },
                        artFront: art(card.front),
                        artBack: art(card.back),
                    },
                })),
                meta: { pagination: { pageCount: 1 } },
            },
        });
    }

    /** Serves FFG's lookup of a token by its numeric id in a locale, answering with an art URL, or with no card for `null`. */
    public serveFfgToken(tokenId: string, locale: CardImageLocale, artUrl: string | null): void {
        this.http.setResponse(`filters[cardUid][$eq]=${tokenId}&locale=${locale}`, {
            body: { data: artUrl ? [{ attributes: { cardNumber: 1, artFront: { data: { attributes: { url: artUrl } } } } }] : [] },
        });
    }

    /** A local file under the working folder, by its path relative to it, or `null` if there is none. */
    public readLocalAsync(relativePath: string): Promise<Buffer | null> {
        return this.workdir.readFileAsync(path.join(this.root, relativePath));
    }

    public async writeLocalAsync(relativePath: string, bytes: Uint8Array): Promise<void> {
        await this.workdir.writeFileAsync(path.join(this.root, relativePath), bytes);
    }

    /** The labels of an object in the store. */
    public async metadataOf(key: string): Promise<Record<string, string>> {
        const head = await this.store.headAsync(key);
        if (!head) {
            throw new Error(`No object at ${key}`);
        }
        return head.metadata;
    }

    private dependencies(): IStageDependencies {
        const http = new SourceHttp(this.http, new TestScheduler(), { ...defaultSourceHttpSettings, attempts: 1 });
        return {
            workdir: this.workdir,
            swudb: new SwudbClient(http),
            ffg: new FfgClient(http),
            stores: {
                getStoreAsync: () => {
                    this.requestsBeforeStore ??= this.http.requests.length;
                    return Promise.resolve(this.storeOverride ?? this.store);
                },
            },
        };
    }
}
