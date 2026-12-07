import type { ICardImageSetConfig } from '../../../utils/cardImages/CardImageSetConfig';
import { CardImagesError } from '../CardImagesErrors';
import type { CardImagesLog } from '../CardImagesLog';
import type { CardImagesStage } from '../CardImagesOptions';
import { CardImagesExitCode } from '../CardImagesOptions';
import type { IRunCommandLine } from '../CommandLine';
import { selectStages } from '../CommandLine';
import { resolveSetConfig } from '../RunConfig';

/** What a stage works on: one set of one `run`. */
export interface IStageContext {
    commandLine: IRunCommandLine;
    setCode: string;

    /** The set's config, with the command line's overrides applied. */
    setConfig: ICardImageSetConfig;
    log: CardImagesLog;
}

/** One stage of the pipeline. */
export interface ICardImageStage {
    readonly stage: CardImagesStage;

    /** Runs the stage for one set. Returns an exit code other than success to stop the run. */
    runAsync(context: IStageContext): Promise<CardImagesExitCode>;
}

/**
 * Runs `run`: the selected stages for each set, one set after another, as the Python script does.
 * A set that fails stops the run, since later sets would only fail the same way.
 */
export class StageRunner {
    private readonly stages: ReadonlyMap<CardImagesStage, ICardImageStage>;
    private readonly log: CardImagesLog;

    public constructor(stages: readonly ICardImageStage[], log: CardImagesLog) {
        this.stages = new Map(stages.map((stage) => [stage.stage, stage]));
        this.log = log;
    }

    public async runAsync(commandLine: IRunCommandLine): Promise<CardImagesExitCode> {
        const selected = selectStages(commandLine.fromStage, commandLine.toStage);
        const missing = selected.filter((stage) => !this.stages.has(stage));
        if (missing.length > 0) {
            throw new CardImagesError(`The ${missing.join(', ')} stage(s) aren't implemented yet; they arrive in BE5 of the unimplemented page automation plan`);
        }

        for (const [index, setCode] of commandLine.sets.entries()) {
            if (commandLine.sets.length > 1) {
                this.log.heading(`Set ${index + 1} of ${commandLine.sets.length}: ${setCode}`);
            }

            const context: IStageContext = {
                commandLine,
                setCode,
                setConfig: resolveSetConfig(setCode, { maxAttempts: commandLine.maxAttempts, leaderAttempts: commandLine.leaderAttempts }),
                log: this.log,
            };

            for (const stage of selected) {
                const exitCode = await this.stages.get(stage).runAsync(context);
                if (exitCode !== CardImagesExitCode.Success) {
                    return exitCode;
                }
            }
        }

        return CardImagesExitCode.Success;
    }
}
