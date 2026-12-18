import { CardImagesExitCode, CardImagesStage } from '../../../../server/scripts/cardImages/CardImagesOptions';
import { CardImagesLog } from '../../../../server/scripts/cardImages/CardImagesLog';
import { runCardImagesAsync } from '../../../../server/scripts/cardImages/cli';
import { parseCommandLine } from '../../../../server/scripts/cardImages/CommandLine';
import type { IRunCommandLine } from '../../../../server/scripts/cardImages/CommandLine';
import type { ICardImageStage, IStageContext } from '../../../../server/scripts/cardImages/stages/StageRunner';
import { StageRunner } from '../../../../server/scripts/cardImages/stages/StageRunner';

describe('Card images tool', function() {
    async function runAsync(...argv: string[]): Promise<{ exitCode: CardImagesExitCode; output: string[] }> {
        const output: string[] = [];
        const exitCode = await runCardImagesAsync(argv, (line) => output.push(line));
        return { exitCode, output };
    }

    it('prints the usage for --help and exits 0', async function() {
        const { exitCode, output } = await runAsync('--help');

        expect(exitCode).toBe(CardImagesExitCode.Success);
        expect(output[0]).toContain('Usage: npm run card-images -- <command> [options]');
    });

    it('exits 2 with the problem for an invalid command line, having done nothing', async function() {
        const { exitCode, output } = await runAsync('run', '--bucket', 'b', '--set', 'IC27', '--from', 'upload', '--to', 'download');

        expect(exitCode).toBe(CardImagesExitCode.StartupFailed);
        expect(output).toEqual(['✗ --from upload comes after --to download; nothing to do', '  · Run with --help to list the commands and options.']);
    });

    it('stops a run at the first stage that isn\'t implemented yet', async function() {
        const { exitCode, output } = await runAsync('run', '--bucket', 'karabast-data-local', '--set', 'IC27', '--to', 'download', '--endpoint', 'http://localhost:9090');

        expect(exitCode).toBe(CardImagesExitCode.Failed);
        expect(output).toEqual(['✗ The download stage(s) aren\'t implemented yet; they arrive in BE5 of the unimplemented page automation plan']);
    });

    it('names the pull request that brings each command not implemented yet', async function() {
        expect((await runAsync('update', '--bucket', 'b')).output).toEqual(['✗ update isn\'t implemented yet; it arrives in BE7 of the unimplemented page automation plan']);
        expect((await runAsync('verify', '--bucket', 'b', '--set', 'IC27')).output).toEqual(['✗ verify isn\'t implemented yet; it arrives in BE6 of the unimplemented page automation plan']);
    });

    describe('stage runner', function() {
        function recordingStage(stage: CardImagesStage, calls: string[], exitCode = CardImagesExitCode.Success): ICardImageStage {
            return {
                stage,
                runAsync: (context: IStageContext) => {
                    calls.push(`${context.setCode}:${stage}`);
                    return Promise.resolve(exitCode);
                },
            };
        }

        function runLine(...argv: string[]): IRunCommandLine {
            return parseCommandLine(['run', '--bucket', 'b', ...argv]) as IRunCommandLine;
        }

        it('runs the selected stages for each set in turn', async function() {
            const calls: string[] = [];
            const stages = [CardImagesStage.Download, CardImagesStage.Resize, CardImagesStage.Truncate].map((stage) => recordingStage(stage, calls));
            const runner = new StageRunner(stages, new CardImagesLog(false, () => undefined));

            const exitCode = await runner.runAsync(runLine('--set', 'IC27,TWI', '--to', 'truncate', '--from', 'resize'));

            expect(exitCode).toBe(CardImagesExitCode.Success);
            expect(calls).toEqual(['IC27:resize', 'IC27:truncate', 'TWI:resize', 'TWI:truncate']);
        });

        it('stops at a stage that fails and returns its exit code', async function() {
            const calls: string[] = [];
            const stages = [
                recordingStage(CardImagesStage.Download, calls),
                recordingStage(CardImagesStage.Resize, calls, CardImagesExitCode.StrictLocales),
            ];
            const runner = new StageRunner(stages, new CardImagesLog(false, () => undefined));

            const exitCode = await runner.runAsync(runLine('--set', 'IC27,TWI', '--to', 'resize'));

            expect(exitCode).toBe(CardImagesExitCode.StrictLocales);
            expect(calls).toEqual(['IC27:download', 'IC27:resize']);
        });

        it('gives each stage the set\'s config with the command line\'s overrides', async function() {
            const configs: number[] = [];
            const stage: ICardImageStage = {
                stage: CardImagesStage.Download,
                runAsync: (context) => {
                    configs.push(context.setConfig.probeLimit, context.setConfig.leaderProbeLimit);
                    return Promise.resolve(CardImagesExitCode.Success);
                },
            };

            await new StageRunner([stage], new CardImagesLog(false, () => undefined)).runAsync(runLine('--set', 'IC27', '--to', 'download', '--leader-attempts', '12'));

            expect(configs).toEqual([194, 12]);
        });
    });
});
