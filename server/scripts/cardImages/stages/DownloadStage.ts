import { CardImageFace, CardImageLocale } from '../../../utils/cardImages/CardImageKeys';
import { CardImageSource } from '../../../utils/cardImages/CardImageLabels';
import { isLandscapeDoubleLeader } from '../../../utils/cardImages/CardImageSetConfig';
import { CardDiscoveryMode, CardImagesExitCode, CardImagesStage } from '../CardImagesOptions';
import { assignCardFaces, swudbPrintingFaces } from '../sources/CardFaces';
import type { IFfgSetIndex } from '../sources/FfgClient';
import { SourceRequestError } from '../sources/SourceHttp';
import type { IDownloadedImage } from '../sources/SourceImage';
import { SourceImageError } from '../sources/SourceImage';
import type { ISwudbPrinting } from '../sources/SwudbApi';
import { SwudbApiError } from '../sources/SwudbApi';
import { checkRevealedCardNumbers, compareSwudbSetSize } from '../sources/SwudbSetSizeCheck';
import { mapWithConcurrencyAsync } from '../util/Concurrency';
import type { IDownloadToSave } from './SourceRecord';
import { readSourceRecordAsync, saveDownloadsAsync } from './SourceRecord';
import type { ICardImageStage, IStageContext } from './StageRunner';
import { downloadTokensAsync } from './TokenDownload';

/**
 * The download stage: source images into `downloaded/`, each with a record of where it came from.
 *
 * - **English** comes from swudb. By default swudb's API lists the revealed cards, with their names,
 *   and the set's card count is checked against swudb's first. If the API fails, or with
 *   `--discovery probe`, the stage probes image URLs from card 1 up instead, as the Python script does.
 * - **Other locales** come from FFG's card database, with a leader's faces swapped to swudb's naming.
 *   Cards FFG hasn't published get English copies in the fallback stage.
 * - **`--ffg-en-fallback`** fills English cards swudb lacks from FFG's English images.
 *
 * A card already downloaded is skipped unless `--overwrite-downloads` is set, except that an English
 * image substituted from FFG is tried on swudb again each run, until swudb has it. A card's faces are
 * saved only once all of them have downloaded, so a card is never left half downloaded.
 */
export class DownloadStage implements ICardImageStage {
    public readonly stage = CardImagesStage.Download;

    public async runAsync(context: IStageContext): Promise<CardImagesExitCode> {
        if (context.commandLine.tokens) {
            await downloadTokensAsync(context, context.commandLine.tokens);
        } else {
            await new CardDownloader(context).runAsync();
        }

        return CardImagesExitCode.Success;
    }
}

/** What happened to one locale's cards. */
interface ILocaleTally {
    downloaded: number[];
    alreadyHere: number;
    notFound: number[];
    failed: string[];
}

/** One card's images from a source, keyed by the face each is saved as. */
type CardFaces = Map<CardImageFace, IDownloadedImage>;

class CardDownloader {
    private readonly context: IStageContext;

    public constructor(context: IStageContext) {
        this.context = context;
    }

    public async runAsync(): Promise<void> {
        const { commandLine, setCode, log } = this.context;
        log.heading(`Download (set=${setCode}, locales=${commandLine.locales.join(',')}, cards ${this.describeCandidates()})`);

        for (const locale of commandLine.locales) {
            const tally: ILocaleTally = { downloaded: [], alreadyHere: 0, notFound: [], failed: [] };
            if (locale === CardImageLocale.English) {
                await this.downloadEnglishAsync(tally);
            } else {
                await this.downloadLocalizedAsync(locale, tally);
            }
            this.report(locale, tally);
        }
    }

    /** The card numbers this run downloads: `--cards`, or every number up to the probing limit. */
    private candidates(): number[] {
        return this.context.commandLine.cards ?? Array.from({ length: this.context.setConfig.probeLimit }, (_, index) => index + 1);
    }

    private describeCandidates(): string {
        const cards = this.context.commandLine.cards;
        return cards ? cards.join(',') : `1-${this.context.setConfig.probeLimit}`;
    }

    private async downloadEnglishAsync(tally: ILocaleTally): Promise<void> {
        const { commandLine, log } = this.context;
        const candidates = this.candidates();
        const pending: number[] = [];
        for (const cardNumber of candidates) {
            if (await this.isDownloadedAsync(CardImageLocale.English, cardNumber, true)) {
                tally.alreadyHere++;
            } else {
                pending.push(cardNumber);
            }
        }

        let printings: ISwudbPrinting[] | null = null;
        if (commandLine.discovery === CardDiscoveryMode.Api) {
            try {
                printings = await this.listRevealedCardsAsync();
            } catch (error) {
                if (!(error instanceof SwudbApiError)) {
                    throw error;
                }
                log.warn(`${error.message}. Probing image URLs instead, as the Python script does.`);
            }
        }

        if (printings) {
            await this.downloadListedCardsAsync(printings, pending, tally);
        } else {
            await this.probeCardsAsync(pending, tally);
        }

        if (commandLine.ffgEnglishFallback) {
            await this.fillFromFfgEnglishAsync(candidates, tally);
        }
    }

    /** The revealed cards from swudb's API, after checking the set's card count against swudb's. */
    private async listRevealedCardsAsync(): Promise<ISwudbPrinting[]> {
        const { setCode, setConfig, dependencies } = this.context;
        compareSwudbSetSize(setCode, setConfig, await dependencies.swudb.getAllSetsAsync());
        const setInfo = await dependencies.swudb.getSetInfoAsync(setCode);
        checkRevealedCardNumbers(setInfo, setConfig);
        return setInfo.cards;
    }

    private async downloadListedCardsAsync(printings: readonly ISwudbPrinting[], pending: readonly number[], tally: ILocaleTally): Promise<void> {
        const { setCode, setConfig, dependencies, commandLine, log } = this.context;
        const listed = new Map(printings.map((printing) => [printing.number, printing]));
        const toDownload = pending.filter((cardNumber) => listed.has(cardNumber));

        await this.forEachCardAsync(toDownload, tally, async (cardNumber) => {
            const printing = listed.get(cardNumber);
            const { faces, configMismatch } = swudbPrintingFaces(setConfig, setCode, printing);
            if (configMismatch) {
                log.error(`Not downloading ${setCode} #${cardNumber}: ${configMismatch}`);
                this.context.dataProblems.push(configMismatch);
                return;
            }

            const images: CardFaces = new Map();
            for (const [face, faceImage] of faces) {
                const result = await dependencies.swudb.getImageAsync(faceImage.path);
                if (!result.image) {
                    tally.failed.push(`#${cardNumber}: swudb lists it, but has no image at ${faceImage.path}`);
                    return;
                }
                images.set(face, result.image);
            }

            await this.saveCardAsync(CardImageLocale.English, cardNumber, images, CardImageSource.Swudb, printing.name);
            tally.downloaded.push(cardNumber);
        }, commandLine.workers);

        for (const cardNumber of pending) {
            if (!listed.has(cardNumber) && !await this.hasDownloadAsync(CardImageLocale.English, cardNumber)) {
                tally.notFound.push(cardNumber);
            }
        }
    }

    private async probeCardsAsync(pending: readonly number[], tally: ILocaleTally): Promise<void> {
        const { setCode, setConfig, dependencies, commandLine } = this.context;
        await this.forEachCardAsync(pending, tally, async (cardNumber) => {
            const probed = await dependencies.swudb.probeCardAsync(setCode, setConfig, cardNumber);
            if (probed) {
                await this.saveCardAsync(CardImageLocale.English, cardNumber, probed.faces, CardImageSource.Swudb);
                tally.downloaded.push(cardNumber);
            } else if (!await this.hasDownloadAsync(CardImageLocale.English, cardNumber)) {
                tally.notFound.push(cardNumber);
            }
        }, commandLine.workers);
    }

    /** `--ffg-en-fallback`: English images swudb lacks, from FFG's English images. */
    private async fillFromFfgEnglishAsync(candidates: readonly number[], tally: ILocaleTally): Promise<void> {
        const { setCode, dependencies, commandLine, log } = this.context;
        const missing: number[] = [];
        for (const cardNumber of candidates) {
            if (!await this.hasDownloadAsync(CardImageLocale.English, cardNumber)) {
                missing.push(cardNumber);
            }
        }
        if (missing.length === 0) {
            return;
        }

        log.info(`FFG English fallback: ${missing.length} card(s) missing from swudb; asking FFG`);
        const index = await dependencies.ffg.getSetIndexAsync(setCode, CardImageLocale.English);
        this.warnIfIncomplete(index);

        const filled: number[] = [];
        const inIndex = missing.filter((cardNumber) => index.cards.has(cardNumber));
        await this.forEachCardAsync(inIndex, tally, async (cardNumber) => {
            if (await this.downloadFromFfgAsync(index, cardNumber, CardImageSource.FfgEnglish, tally)) {
                filled.push(cardNumber);
            }
        }, commandLine.workers);

        filled.sort((a, b) => a - b);
        const filledSet = new Set(filled);
        const stillMissing = missing.filter((cardNumber) => !filledSet.has(cardNumber));
        tally.notFound = tally.notFound.filter((cardNumber) => !filledSet.has(cardNumber));
        log.info(
            `FFG English fallback: substituted ${filled.length} of ${missing.length} card(s)` +
            (filled.length > 0 ? `: ${filled.join(', ')}` : '') +
            (stillMissing.length > 0 ? `; still missing: ${stillMissing.join(', ')}` : '')
        );
    }

    private async downloadLocalizedAsync(locale: CardImageLocale, tally: ILocaleTally): Promise<void> {
        const { setCode, dependencies, commandLine, log } = this.context;
        const index = await dependencies.ffg.getSetIndexAsync(setCode, locale);
        this.warnIfIncomplete(index);
        if (index.cards.size === 0) {
            log.info(`${locale}: FFG has no images for ${setCode} yet; the fallback stage gives its cards English copies`);
            return;
        }

        const pending: number[] = [];
        for (const cardNumber of this.candidates()) {
            if (!index.cards.has(cardNumber)) {
                continue;
            }
            if (await this.isDownloadedAsync(locale, cardNumber, false)) {
                tally.alreadyHere++;
            } else {
                pending.push(cardNumber);
            }
        }

        await this.forEachCardAsync(pending, tally, async (cardNumber) => {
            if (await this.downloadFromFfgAsync(index, cardNumber, CardImageSource.Ffg, tally)) {
                tally.downloaded.push(cardNumber);
            }
        }, commandLine.workers);
    }

    /**
     * Downloads a card's images from FFG. FFG's front is a leader's unit side and its back the leader
     * side, the opposite of swudb, so the faces are named by {@link assignCardFaces} to match swudb.
     */
    private async downloadFromFfgAsync(index: IFfgSetIndex, cardNumber: number, source: CardImageSource, tally: ILocaleTally): Promise<boolean> {
        const { setConfig, dependencies } = this.context;
        const art = index.cards.get(cardNumber);
        const front = await dependencies.ffg.getImageAsync(art.frontUrl);
        const back = art.backUrl ? await dependencies.ffg.getImageAsync(art.backUrl) : null;
        if (!front.image || (back && !back.image)) {
            tally.failed.push(`#${cardNumber}: FFG lists it, but has no image at ${!front.image ? art.frontUrl : art.backUrl}`);
            return false;
        }

        await this.saveCardAsync(index.locale, cardNumber, assignCardFaces(setConfig, cardNumber, front.image, back?.image ?? null), source);
        return true;
    }

    /**
     * Saves a card's faces, the one that marks it as downloaded last, so a run stopped partway
     * downloads the whole card again next time.
     */
    private saveCardAsync(locale: CardImageLocale, cardNumber: number, faces: CardFaces, source: CardImageSource, cardName?: string): Promise<void> {
        const { workdir } = this.context.dependencies;
        const marker = this.markerFace(cardNumber);
        const ordered = Array.from(faces).sort(([a], [b]) => Number(a === marker) - Number(b === marker));
        const downloads: IDownloadToSave[] = ordered.map(([face, image]) => ({
            path: workdir.cardDownloadPath(this.context.setCode, locale, cardNumber, face),
            image,
            source,
            cardName,
        }));

        this.context.log.detail(`+ ${locale}/${downloads.map((download) => download.path.split(/[\\/]/).pop()).join(', ')} (${source})`);
        return saveDownloadsAsync(workdir, downloads);
    }

    /** The face whose download marks a card as downloaded: `NNN`, or `NNN-base` for a leader with two landscape faces, which has no `NNN`. */
    private markerFace(cardNumber: number): CardImageFace {
        return isLandscapeDoubleLeader(this.context.setConfig, cardNumber) ? CardImageFace.Base : CardImageFace.Primary;
    }

    private hasDownloadAsync(locale: CardImageLocale, cardNumber: number): Promise<boolean> {
        const { workdir } = this.context.dependencies;
        return workdir.existsAsync(workdir.cardDownloadPath(this.context.setCode, locale, cardNumber, this.markerFace(cardNumber)));
    }

    /**
     * True if the card needn't be downloaded: it's here already and `--overwrite-downloads` isn't set.
     * @param retrySubstitutes Treat an English image substituted from FFG as missing, so swudb is tried again.
     */
    private async isDownloadedAsync(locale: CardImageLocale, cardNumber: number, retrySubstitutes: boolean): Promise<boolean> {
        if (this.context.commandLine.overwriteDownloads || !await this.hasDownloadAsync(locale, cardNumber)) {
            return false;
        }

        if (!retrySubstitutes) {
            return true;
        }

        const { workdir } = this.context.dependencies;
        const record = await readSourceRecordAsync(workdir, workdir.cardDownloadPath(this.context.setCode, locale, cardNumber, this.markerFace(cardNumber)));
        return record?.source !== CardImageSource.FfgEnglish;
    }

    /** Runs `work` for each card, recording a failed request against the card and carrying on. */
    private async forEachCardAsync(cardNumbers: readonly number[], tally: ILocaleTally, work: (cardNumber: number) => Promise<void>, workers: number): Promise<void> {
        await mapWithConcurrencyAsync(cardNumbers, workers, async (cardNumber) => {
            try {
                await work(cardNumber);
            } catch (error) {
                if (!(error instanceof SourceRequestError || error instanceof SourceImageError)) {
                    throw error;
                }
                tally.failed.push(`#${cardNumber}: ${error.message}`);
            }
        });
    }

    private warnIfIncomplete(index: IFfgSetIndex): void {
        if (!index.complete) {
            this.context.log.warn(index.warning);
        }
    }

    private report(locale: CardImageLocale, tally: ILocaleTally): void {
        const { log } = this.context;
        const notFoundLabel = locale === CardImageLocale.English ? 'not on swudb yet' : 'not on FFG yet';
        const parts = [`${tally.downloaded.length} downloaded`, `${tally.alreadyHere} already here`];
        if (locale === CardImageLocale.English) {
            parts.push(`${tally.notFound.length} ${notFoundLabel}`);
        }
        if (tally.failed.length > 0) {
            parts.push(`${tally.failed.length} failed`);
        }

        log.info(`${locale}: ${parts.join(', ')}`);
        if (tally.downloaded.length > 0) {
            log.detail(`downloaded: ${[...tally.downloaded].sort((a, b) => a - b).join(', ')}`);
        }
        if (tally.notFound.length > 0) {
            log.detail(`${notFoundLabel}: ${[...tally.notFound].sort((a, b) => a - b).join(', ')}`);
        }
        for (const failure of tally.failed) {
            log.warn(`${locale} ${failure}`);
        }
    }
}
