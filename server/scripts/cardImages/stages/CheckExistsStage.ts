import { createHash } from 'node:crypto';
import { CardImageLocale } from '../../../utils/cardImages/CardImageKeys';
import type { ICardImageFileLabels, ICardMainFileLabels } from '../../../utils/cardImages/CardImageLabels';
import {
    CardImageOrientation,
    CardImageSource,
    readCardMainFileLabels,
    writeCardImageFileLabels,
    writeCardMainFileLabels
} from '../../../utils/cardImages/CardImageLabels';
import { CardImagesExitCode, CardImagesStage } from '../CardImagesOptions';
import { cardImageProcessingVersion } from '../processing/ImageVariants';
import { readImageSizeAsync } from '../processing/RgbImage';
import type { ICardImageStore, IStoredObjectHead } from '../storage/ICardImageStore';
import { mapWithConcurrencyAsync } from '../util/Concurrency';
import type { ILayoutDownloads, ILayoutItem, ImageLayout, IProcessedFile } from './ImageLayout';
import { ImageLayoutKind } from './ImageLayout';
import type { ISummaryColumn } from './LocaleSummary';
import { formatLocaleSummary, LocaleCounts } from './LocaleSummary';
import type { IDownloadDescription } from './SourceRecord';
import { describeDownloadAsync } from './SourceRecord';
import type { ICardImageStage, IStageContext } from './StageRunner';
import { describeTarget } from './StageRunner';
import type { IUploadJob } from './UploadCheck';
import { classifyUpload, mayEnglishCopyReplace, UploadCheckStatus } from './UploadCheck';

/** A processed image found locally, to check against S3. */
interface ICandidate {
    locale: CardImageLocale;
    item: ILayoutItem;
    file: IProcessedFile;
}

const checkSummaryColumns: readonly ISummaryColumn<UploadCheckStatus>[] = [
    { label: 'up-to-date', results: [UploadCheckStatus.UpToDate], alwaysShown: true },
    { label: 'new', results: [UploadCheckStatus.New], alwaysShown: true },

    // As in the Python script, a file needing only new headers counts as changed; upload still copies it rather than uploading it again.
    { label: 'changed', results: [UploadCheckStatus.Changed, UploadCheckStatus.HeadersChanged], alwaysShown: true },
    { label: 'check-failed', results: [UploadCheckStatus.CheckFailed], alwaysShown: false },
    { label: 'pinned', results: [UploadCheckStatus.Pinned], alwaysShown: false },
    { label: 'kept', results: [UploadCheckStatus.KeptLocalized], alwaysShown: false },
];

/**
 * The check-exists stage: compares every processed image with S3 and decides what upload does with
 * it (see {@link UploadCheckStatus}). It reads S3 but never writes. Besides the Python script's
 * comparison of bytes and Cache-Control, it compares each file's labels, works out the labels to
 * write from the downloads' records, leaves pinned cards and tokens alone unless the run names them
 * with `--cards` or pins them again with `--pin`, and never lets an English copy replace a localized
 * image from FFG or one made by hand.
 */
export class CheckExistsStage implements ICardImageStage {
    public readonly stage = CardImagesStage.CheckExists;

    public async runAsync(context: IStageContext): Promise<CardImagesExitCode> {
        const { commandLine, log } = context;
        log.heading(`Check S3 (${describeTarget(context)}, locales=${commandLine.locales.join(',')})`);
        const store = await context.dependencies.stores.getStoreAsync();

        const candidates = await this.findCandidatesAsync(context);
        if (candidates.length === 0) {
            log.warn('Nothing to check: no processed images');
            context.state.uploadJobs = [];
            return CardImagesExitCode.Success;
        }

        log.info(`${candidates.length} candidate files in s3://${store.bucket}/`);
        const checker = new UploadChecker(context, store);
        const jobs = await mapWithConcurrencyAsync(candidates, commandLine.workers, (candidate) => checker.checkAsync(candidate));
        context.state.uploadJobs = jobs;

        this.report(context, jobs);
        return CardImagesExitCode.Success;
    }

    private async findCandidatesAsync(context: IStageContext): Promise<ICandidate[]> {
        const { commandLine, layout, dependencies } = context;
        const candidates: ICandidate[] = [];
        for (const locale of commandLine.locales) {
            for (const item of await layout.listProcessedItemsAsync(locale)) {
                for (const file of layout.processedFiles(locale, item)) {
                    if (await dependencies.workdir.existsAsync(file.path)) {
                        candidates.push({ locale, item, file });
                    }
                }
            }
        }

        return candidates;
    }

    private report(context: IStageContext, jobs: readonly IUploadJob[]): void {
        const { commandLine, layout, log } = context;
        const counts = new LocaleCounts<UploadCheckStatus>();
        for (const job of jobs) {
            counts.add(job.file.locale, job.status);
            log.detail(`${job.status}: ${job.file.key}${job.detail ? ` (${job.detail})` : ''}`);
        }

        log.info(`Check summary (${describeTarget(context)})`);
        formatLocaleSummary(commandLine.locales, checkSummaryColumns, counts).forEach((line) => log.line(line));

        const pinned = owners(layout, jobs.filter((job) => job.status === UploadCheckStatus.Pinned));
        if (pinned.length > 0) {
            const override = layout.kind === ImageLayoutKind.Cards
                ? 'Name a card with --cards to update it anyway.'
                : 'Run with --pin to replace a pinned token anyway; it stays pinned.';
            log.info(`Pinned, so left alone: ${pinned.join(', ')}. ${override}`);
        }

        const kept = jobs.filter((job) => job.status === UploadCheckStatus.KeptLocalized);
        if (kept.length > 0) {
            log.info(`${kept.length} localized image(s) kept rather than replaced with English copies; see --verbose for which`);
        }

        for (const job of jobs.filter((candidate) => candidate.status === UploadCheckStatus.CheckFailed)) {
            log.warn(`Couldn't check ${job.file.key}: ${job.detail}`);
        }
    }
}

/** Checks one set's files, reading each S3 object, download record and pin once however many files need it. */
class UploadChecker {
    private readonly context: IStageContext;
    private readonly store: ICardImageStore;
    private readonly heads = new Map<string, Promise<IStoredObjectHead | null>>();
    private readonly downloads = new Map<CardImageLocale, Promise<ILayoutDownloads>>();
    private readonly descriptions = new Map<string, Promise<IDownloadDescription>>();
    private readonly pins = new Map<string, Promise<boolean>>();

    public constructor(context: IStageContext, store: ICardImageStore) {
        this.context = context;
        this.store = store;
    }

    public async checkAsync({ locale, item, file }: ICandidate): Promise<IUploadJob> {
        const { layout, cacheControl, dependencies } = this.context;
        const job: IUploadJob = { file, item, isMainFile: layout.isMainFile(file, item), status: UploadCheckStatus.CheckFailed, cacheControl, metadata: {} };
        try {
            if (await this.isLeftPinnedAsync(item)) {
                job.status = UploadCheckStatus.Pinned;
                return job;
            }

            const bytes = await dependencies.workdir.readFileAsync(file.path);
            const head = await this.headAsync(file.key);
            const fileLabels = await this.fileLabelsAsync(locale, item);
            job.metadata = job.isMainFile
                ? writeCardMainFileLabels(await this.mainFileLabelsAsync(fileLabels, bytes, head, item))
                : writeCardImageFileLabels(fileLabels);

            if (head && fileLabels.source === CardImageSource.EnglishCopy) {
                const englishHead = await this.headAsync(layout.counterpartIn(CardImageLocale.English, file, item).key);
                if (!mayEnglishCopyReplace(head, englishHead)) {
                    job.status = UploadCheckStatus.KeptLocalized;
                    job.detail = 'S3 has a localized image, which an English copy never replaces';
                    return job;
                }
            }

            job.status = classifyUpload(head, md5Hex(bytes), cacheControl, job.metadata);
        } catch (error) {
            job.status = UploadCheckStatus.CheckFailed;
            job.detail = (error as Error)?.message ?? String(error);
        }

        return job;
    }

    /**
     * True if the item's card or token is pinned and the run neither names it with `--cards` nor pins
     * it with `--pin`, so its files are left alone. Every token run names its tokens, so for a token
     * only `--pin` overrides the pin.
     */
    private isLeftPinnedAsync(item: ILayoutItem): Promise<boolean> {
        const { commandLine, layout } = this.context;
        const mainFileKey = layout.mainFileKey(item);
        let pinned = this.pins.get(mainFileKey);
        if (!pinned) {
            pinned = commandLine.pin || (item.cardNumber !== undefined && commandLine.cards?.includes(item.cardNumber))
                ? Promise.resolve(false)
                : this.headAsync(mainFileKey).then((head) => readCardMainFileLabels(head?.metadata)?.pinned === true);
            this.pins.set(mainFileKey, pinned);
        }
        return pinned;
    }

    private async fileLabelsAsync(locale: CardImageLocale, item: ILayoutItem): Promise<ICardImageFileLabels> {
        const description = await this.describeAsync(locale, item);
        const labels: ICardImageFileLabels = { source: description.source, processingVersion: cardImageProcessingVersion };
        if (description.sourceEtag) {
            labels.sourceEtag = description.sourceEtag;
        }
        return labels;
    }

    /**
     * The main file's labels. The name comes from the download's record, or, when the cards were found
     * by probing or are tokens, from the labels already in S3, or else the layout's default. A pin
     * already in S3 is kept, so no run ever clears one; `--pin` sets it.
     */
    private async mainFileLabelsAsync(fileLabels: ICardImageFileLabels, bytes: Buffer, head: IStoredObjectHead | null, item: ILayoutItem): Promise<ICardMainFileLabels> {
        const description = await this.describeAsync(CardImageLocale.English, item);
        const existing = readCardMainFileLabels(head?.metadata);
        const size = await readImageSizeAsync(bytes);
        return {
            ...fileLabels,
            cardName: description.cardName ?? existing?.cardName ?? this.context.layout.defaultName(item),
            orientation: size.width > size.height ? CardImageOrientation.Landscape : CardImageOrientation.Portrait,
            pinned: this.context.commandLine.pin || existing?.pinned === true,
        };
    }

    /**
     * Where an item's images in a locale came from: its download there, as recorded; or, with no
     * download, a copy of the English image, made by the fallback stage.
     */
    private describeAsync(locale: CardImageLocale, item: ILayoutItem): Promise<IDownloadDescription> {
        const cacheKey = `${locale}/${item.stem}`;
        let description = this.descriptions.get(cacheKey);
        if (!description) {
            description = this.readDescriptionAsync(locale, item);
            this.descriptions.set(cacheKey, description);
        }
        return description;
    }

    private async readDescriptionAsync(locale: CardImageLocale, item: ILayoutItem): Promise<IDownloadDescription> {
        let downloads = this.downloads.get(locale);
        if (!downloads) {
            downloads = this.context.layout.listDownloadsAsync(locale);
            this.downloads.set(locale, downloads);
        }

        const download = (await downloads).byStem.get(item.stem);
        if (download) {
            return describeDownloadAsync(this.context.dependencies.workdir, download.path);
        }
        if (locale === CardImageLocale.English) {
            return { source: CardImageSource.Manual };
        }

        const english = await this.describeAsync(CardImageLocale.English, item);
        return english.sourceEtag ? { source: CardImageSource.EnglishCopy, sourceEtag: english.sourceEtag } : { source: CardImageSource.EnglishCopy };
    }

    private headAsync(key: string): Promise<IStoredObjectHead | null> {
        let head = this.heads.get(key);
        if (!head) {
            head = this.store.headAsync(key);
            this.heads.set(key, head);
        }
        return head;
    }
}

function md5Hex(bytes: Uint8Array): string {
    return createHash('md5').update(bytes)
        .digest('hex');
}

/** The cards or tokens the jobs belong to, each once, in number order. */
function owners(layout: ImageLayout, jobs: readonly IUploadJob[]): string[] {
    return Array.from(new Set(jobs.map((job) => layout.owner(job.item)))).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
}
