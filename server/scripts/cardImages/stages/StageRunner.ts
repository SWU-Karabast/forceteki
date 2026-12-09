import { Contract } from '../../../game/core/utils/Contract';
import type { CardImagesLog } from '../CardImagesLog';
import type { CardImageCacheControl } from '../CardImagesOptions';
import { CardImagesExitCode, CardImagesStage } from '../CardImagesOptions';
import type { IRunCommandLine } from '../CommandLine';
import { selectStages } from '../CommandLine';
import type { IRunSetConfig } from '../RunConfig';
import { cacheControlForSet, resolveSetConfig } from '../RunConfig';
import { SetSizeMismatchError } from '../sources/SwudbSetSizeCheck';
import type { ImageLayout } from './ImageLayout';
import { CardImageLayout, TokenImageLayout } from './ImageLayout';
import type { IStageDependencies } from './StageDependencies';
import type { IUploadJob } from './UploadCheck';

/** What the stages of one set pass to each other within a run. */
export interface ISetRunState {

    /** check-exists' findings, which upload acts on. */
    uploadJobs?: IUploadJob[];
}

/** What a stage works on: one set of one `run`. */
export interface IStageContext {
    commandLine: IRunCommandLine;
    setCode: string;

    /** The set's config, with the command line's overrides applied. */
    setConfig: IRunSetConfig;

    /** Where the set's images (or, in token mode, its tokens) are kept and uploaded. */
    layout: ImageLayout;
    cacheControl: CardImageCacheControl;
    dependencies: IStageDependencies;
    log: CardImagesLog;
    state: ISetRunState;

    /**
     * Problems a person has to fix, such as our data disagreeing with swudb's. A stage that finds one
     * adds it and carries on with the rest of its work; the run then exits with {@link CardImagesExitCode.Failed}.
     */
    dataProblems: string[];
}

/** How stage headings name what a run works on. */
export function describeTarget(context: IStageContext): string {
    return context.commandLine.tokens ? `tokens of ${context.setCode}` : `set=${context.setCode}`;
}

/** One stage of the pipeline. */
export interface ICardImageStage {
    readonly stage: CardImagesStage;

    /** Runs the stage for one set. Returns an exit code other than success to stop the run. */
    runAsync(context: IStageContext): Promise<CardImagesExitCode>;
}

const stagesThatUseS3: ReadonlySet<CardImagesStage> = new Set([CardImagesStage.CheckExists, CardImagesStage.Upload]);

/**
 * Runs `run`: the selected stages for each set, one set after another, as the Python script does.
 *
 * - A stage that returns an exit code other than success (`--strict-locales` finding English copies)
 *   stops the run, as does an error, since later sets would only meet the same problem.
 * - A set whose card count disagrees with swudb's is skipped instead, and the other sets go ahead:
 *   that problem is the set's own. The run then exits with {@link CardImagesExitCode.Failed}, as it
 *   does when a stage reports any other problem a person has to fix.
 */
export class StageRunner {
    private readonly stages: ReadonlyMap<CardImagesStage, ICardImageStage>;
    private readonly dependencies: IStageDependencies;
    private readonly log: CardImagesLog;

    public constructor(stages: readonly ICardImageStage[], dependencies: IStageDependencies, log: CardImagesLog) {
        this.stages = new Map(stages.map((stage) => [stage.stage, stage]));
        this.dependencies = dependencies;
        this.log = log;
    }

    public async runAsync(commandLine: IRunCommandLine): Promise<CardImagesExitCode> {
        const selected = selectStages(commandLine.fromStage, commandLine.toStage);
        const missing = selected.filter((stage) => !this.stages.has(stage));
        Contract.assertTrue(missing.length === 0, `No implementation for the ${missing.join(', ')} stage(s)`);

        // Check the AWS credentials now, rather than after downloads that can take minutes.
        if (selected.some((stage) => stagesThatUseS3.has(stage))) {
            await this.dependencies.stores.getStoreAsync();
        }

        const dataProblems: string[] = [];
        for (const [index, setCode] of commandLine.sets.entries()) {
            if (commandLine.sets.length > 1) {
                this.log.heading(`Set ${index + 1} of ${commandLine.sets.length}: ${setCode}`);
            }

            const context: IStageContext = {
                commandLine,
                setCode,
                setConfig: resolveSetConfig(setCode, { maxAttempts: commandLine.maxAttempts, leaderAttempts: commandLine.leaderAttempts }),
                layout: commandLine.tokens
                    ? new TokenImageLayout(this.dependencies.workdir, setCode, commandLine.tokens)
                    : new CardImageLayout(this.dependencies.workdir, setCode, commandLine.cards),
                cacheControl: cacheControlForSet(setCode),
                dependencies: this.dependencies,
                log: this.log,
                state: {},
                dataProblems,
            };

            try {
                for (const stage of selected) {
                    const exitCode = await this.stages.get(stage).runAsync(context);
                    if (exitCode !== CardImagesExitCode.Success) {
                        return exitCode;
                    }
                }
            } catch (error) {
                if (!(error instanceof SetSizeMismatchError)) {
                    throw error;
                }

                this.log.error(`Skipping the rest of ${setCode}: ${error.message}`);
                dataProblems.push(error.message);
            }
        }

        if (dataProblems.length > 0) {
            this.log.heading(`${dataProblems.length} problem(s) a person has to fix`);
            for (const problem of dataProblems) {
                this.log.error(problem);
            }
            return CardImagesExitCode.Failed;
        }

        return CardImagesExitCode.Success;
    }
}
