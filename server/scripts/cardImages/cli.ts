import { CardImagesError } from './CardImagesErrors';
import { CardImagesLog } from './CardImagesLog';
import { CardImagesCommand, CardImagesExitCode } from './CardImagesOptions';
import type { CardImagesCommandLine } from './CommandLine';
import { cardImagesUsage, parseCommandLine } from './CommandLine';
import { CheckExistsStage } from './stages/CheckExistsStage';
import { DownloadStage } from './stages/DownloadStage';
import { FallbackStage } from './stages/FallbackStage';
import { ResizeStage, TruncateStage } from './stages/ProcessingStages';
import type { StageDependenciesFactory } from './stages/StageDependencies';
import { createStageDependencies } from './stages/StageDependencies';
import type { ICardImageStage } from './stages/StageRunner';
import { StageRunner } from './stages/StageRunner';
import { UploadStage } from './stages/UploadStage';

/**
 * The card-image tool: `npm run card-images -- <command> [options]` (`--help` lists them).
 *
 * It replaces the Python image pipeline in forceteki-client and runs from a developer's machine or
 * the scheduled workflow, never inside the game server. It lives under `server/` so the server build,
 * lint and non-game specs cover it, but nothing in the server imports it (a lint rule enforces that),
 * because it uses devDependencies such as sharp that the production image doesn't install.
 */

/** The pull request of the implementation plan that brings each command not implemented yet. */
const commandsArrivingLater = new Map<CardImagesCommand, string>([
    [CardImagesCommand.Update, 'BE7'],
    [CardImagesCommand.Full, 'BE7'],
    [CardImagesCommand.Verify, 'BE6'],
    [CardImagesCommand.RebuildIndex, 'BE6'],
    [CardImagesCommand.Restore, 'BE6'],
    [CardImagesCommand.Pin, 'BE6'],
    [CardImagesCommand.Unpin, 'BE6'],
]);

/** The stages of `run`, in the Python script's order. */
const pipelineStages: readonly ICardImageStage[] = [
    new DownloadStage(),
    new ResizeStage(),
    new TruncateStage(),
    new FallbackStage(),
    new CheckExistsStage(),
    new UploadStage(),
];

/**
 * Runs the tool and returns its exit code.
 * @param argv The arguments after the script name.
 * @param writeLine Where output goes; specs pass a collector.
 * @param createDependencies Builds what the stages work with; specs pass fakes.
 */
export async function runCardImagesAsync(
    argv: readonly string[],
    writeLine?: (line: string) => void,
    createDependencies: StageDependenciesFactory = createStageDependencies
): Promise<CardImagesExitCode> {
    let commandLine: CardImagesCommandLine | null;
    const startupLog = new CardImagesLog(false, writeLine);
    try {
        commandLine = parseCommandLine(argv);
    } catch (error) {
        if (error instanceof CardImagesError) {
            startupLog.error(error.message);
            startupLog.info('Run with --help to list the commands and options.');
            return error.exitCode;
        }
        throw error;
    }

    if (commandLine === null) {
        (writeLine ?? ((line: string) => process.stdout.write(line + '\n')))(cardImagesUsage);
        return CardImagesExitCode.Success;
    }

    const log = new CardImagesLog(commandLine.verbose, writeLine);
    try {
        return await runCommandAsync(commandLine, log, createDependencies);
    } catch (error) {
        if (error instanceof CardImagesError) {
            log.error(error.message);
            return error.exitCode;
        }

        log.error(commandLine.verbose ? (error as Error)?.stack ?? String(error) : `${(error as Error)?.message ?? String(error)} (run with --verbose for details)`);
        return CardImagesExitCode.Failed;
    }
}

function runCommandAsync(commandLine: CardImagesCommandLine, log: CardImagesLog, createDependencies: StageDependenciesFactory): Promise<CardImagesExitCode> {
    if (commandLine.command === CardImagesCommand.Run) {
        return new StageRunner(pipelineStages, createDependencies(commandLine, log), log).runAsync(commandLine);
    }

    throw new CardImagesError(`${commandLine.command} isn't implemented yet; it arrives in ${commandsArrivingLater.get(commandLine.command)} of the unimplemented page automation plan`);
}

if (require.main === module) {
    runCardImagesAsync(process.argv.slice(2))
        .then((exitCode) => {
            process.exitCode = exitCode;
        })
        .catch((error: unknown) => {
            process.stderr.write(`${(error as Error)?.stack ?? String(error)}\n`);
            process.exitCode = CardImagesExitCode.Failed;
        });
}
