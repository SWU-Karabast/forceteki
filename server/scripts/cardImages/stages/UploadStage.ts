import { Contract } from '../../../game/core/utils/Contract';
import { cardImageContentType, CardImagesExitCode, CardImagesStage } from '../CardImagesOptions';
import type { ICardImageStore } from '../storage/ICardImageStore';
import { mapWithConcurrencyAsync } from '../util/Concurrency';
import type { ISummaryColumn } from './LocaleSummary';
import { formatLocaleSummary, LocaleCounts } from './LocaleSummary';
import type { ICardImageStage, IStageContext } from './StageRunner';
import { describeTarget } from './StageRunner';
import type { IUploadJob } from './UploadCheck';
import { statusesToWrite, UploadCheckStatus } from './UploadCheck';

/** What upload did with a file. */
export enum UploadOutcome {
    UploadedNew = 'uploadedNew',
    UploadedChanged = 'uploadedChanged',

    /** Copied onto itself with new headers and labels, without uploading the bytes again. */
    RewroteHeaders = 'rewroteHeaders',
    Failed = 'failed',

    /** A card's or token's main file, not written because another of its files wasn't. */
    HeldBack = 'heldBack',
}

const uploadSummaryColumns: readonly ISummaryColumn<UploadOutcome>[] = [
    { label: 'uploaded-new', results: [UploadOutcome.UploadedNew], alwaysShown: true },
    { label: 'uploaded-changed', results: [UploadOutcome.UploadedChanged, UploadOutcome.RewroteHeaders], alwaysShown: true },
    { label: 'failed', results: [UploadOutcome.Failed], alwaysShown: false },
    { label: 'held-back', results: [UploadOutcome.HeldBack], alwaysShown: false },
];

/**
 * The upload stage: writes what check-exists found new or changed, with `image/webp`, the set's
 * Cache-Control and the files' labels. A file needing only new headers or labels is copied onto
 * itself with every label sent again, since a copy keeps none it isn't sent.
 *
 * A card's or token's main file goes last, in a second pass, and only if all its other files were
 * written. Until then S3 still has the old main file, or none, so the next run sees the card or token
 * as unfinished and does it again. A file that fails is reported and the run carries on, as in the
 * Python script; the next run retries it.
 */
export class UploadStage implements ICardImageStage {
    public readonly stage = CardImagesStage.Upload;

    public async runAsync(context: IStageContext): Promise<CardImagesExitCode> {
        const { commandLine, layout, log } = context;
        const jobs = context.state.uploadJobs;
        Contract.assertNotNullLike(jobs, 'Upload runs after check-exists, which plans it');

        const toWrite = jobs.filter((job) => statusesToWrite.has(job.status));
        log.heading(`Upload (${describeTarget(context)}, dry run: ${commandLine.dryRun ? 'yes' : 'no'}, files: ${toWrite.length})`);
        if (toWrite.length === 0) {
            log.info('Nothing to upload');
            return CardImagesExitCode.Success;
        }

        if (commandLine.dryRun) {
            const count = (status: UploadCheckStatus) => toWrite.filter((job) => job.status === status).length;
            log.info(
                `Dry run: would write ${toWrite.length} files (${count(UploadCheckStatus.New)} new + ${count(UploadCheckStatus.Changed)} changed + ` +
                `${count(UploadCheckStatus.HeadersChanged)} header-only); nothing written`
            );
            return CardImagesExitCode.Success;
        }

        const store = await context.dependencies.stores.getStoreAsync();
        const failures: string[] = [];
        const unfinished = new Set(jobs.filter((job) => job.status === UploadCheckStatus.CheckFailed).map((job) => layout.mainFileKey(job.item)));
        const outcomes = new LocaleCounts<UploadOutcome>();
        const record = (job: IUploadJob, outcome: UploadOutcome): void => {
            outcomes.add(job.file.locale, outcome);
            log.detail(`${outcome}: ${job.file.key}`);
        };

        await mapWithConcurrencyAsync(toWrite.filter((job) => !job.isMainFile), commandLine.workers, async (job) => {
            const outcome = await this.writeAsync(context, store, job, failures);
            if (outcome === UploadOutcome.Failed) {
                unfinished.add(layout.mainFileKey(job.item));
            }
            record(job, outcome);
        });

        const heldBack: string[] = [];
        await mapWithConcurrencyAsync(toWrite.filter((job) => job.isMainFile), commandLine.workers, async (job) => {
            if (unfinished.has(layout.mainFileKey(job.item))) {
                heldBack.push(layout.owner(job.item));
                record(job, UploadOutcome.HeldBack);
                return;
            }
            record(job, await this.writeAsync(context, store, job, failures));
        });

        log.info(`Upload summary (${describeTarget(context)})`);
        formatLocaleSummary(commandLine.locales, uploadSummaryColumns, outcomes).forEach((line) => log.line(line));
        for (const failure of failures) {
            log.warn(`Upload failed: ${failure}`);
        }
        if (heldBack.length > 0) {
            log.warn(
                `Main file held back for ${layout.kind}(s) ${heldBack.sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).join(', ')}: ` +
                `some of their other files weren't written, so the next run does these ${layout.kind}s again`
            );
        }

        return CardImagesExitCode.Success;
    }

    private async writeAsync(context: IStageContext, store: ICardImageStore, job: IUploadJob, failures: string[]): Promise<UploadOutcome> {
        const headers = { contentType: cardImageContentType, cacheControl: job.cacheControl, metadata: job.metadata };
        try {
            if (job.status === UploadCheckStatus.HeadersChanged) {
                await store.copyAsync(job.file.key, job.file.key, headers);
                return UploadOutcome.RewroteHeaders;
            }

            const bytes = await context.dependencies.workdir.readFileAsync(job.file.path);
            await store.putAsync(job.file.key, bytes, headers);
            return job.status === UploadCheckStatus.New ? UploadOutcome.UploadedNew : UploadOutcome.UploadedChanged;
        } catch (error) {
            failures.push(`${job.file.key}: ${(error as Error)?.message ?? String(error)}`);
            return UploadOutcome.Failed;
        }
    }
}
