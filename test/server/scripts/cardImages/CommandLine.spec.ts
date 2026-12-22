import { CardImageLocale } from '../../../../server/utils/cardImages/CardImageKeys';
import { CardImagesUsageError } from '../../../../server/scripts/cardImages/CardImagesErrors';
import { CardDiscoveryMode, CardImagesCommand, CardImagesStage, defaultImageSettings } from '../../../../server/scripts/cardImages/CardImagesOptions';
import type { CardImagesCommandLine, IRunCommandLine } from '../../../../server/scripts/cardImages/CommandLine';
import { parseCommandLine, selectStages } from '../../../../server/scripts/cardImages/CommandLine';

describe('Card images command line', function() {
    function parse(...argv: string[]): CardImagesCommandLine {
        return parseCommandLine(argv);
    }

    function parseRun(...argv: string[]): IRunCommandLine {
        return parse('run', '--bucket', 'karabast-data-local', ...argv) as IRunCommandLine;
    }

    function usageErrorOf(...argv: string[]): string {
        try {
            parseCommandLine(argv);
        } catch (error) {
            expect(error).toBeInstanceOf(CardImagesUsageError);
            return (error as Error).message;
        }
        throw new Error(`Expected a usage error for: ${argv.join(' ')}`);
    }

    it('asks for help with no arguments or --help', function() {
        expect(parseCommandLine([])).toBeNull();
        expect(parseCommandLine(['run', '--help'])).toBeNull();
        expect(parseCommandLine(['-h'])).toBeNull();
    });

    it('reads a run with the Python script\'s defaults', function() {
        const commandLine = parseRun('--set', 'ic27');

        expect(commandLine).toEqual({
            command: CardImagesCommand.Run,
            bucket: 'karabast-data-local',
            endpoint: undefined,
            awsProfile: undefined,
            autoLogin: true,
            dryRun: false,
            workers: 8,
            workdir: 'card-images',
            verbose: false,
            sets: ['IC27'],
            locales: [CardImageLocale.English, CardImageLocale.French, CardImageLocale.German, CardImageLocale.Spanish, CardImageLocale.Italian],
            fromStage: CardImagesStage.Download,
            toStage: CardImagesStage.Upload,
            tokens: undefined,
            cards: undefined,
            pin: false,
            discovery: CardDiscoveryMode.Api,
            ffgEnglishFallback: false,
            strictLocales: false,
            overwriteDownloads: false,
            maxAttempts: undefined,
            leaderAttempts: undefined,
            imageSettings: { ...defaultImageSettings },
        });
    });

    it('reads every run option', function() {
        const commandLine = parseRun(
            '--set', 'IC27,TWI', '--endpoint', 'http://localhost:9090', '--aws-profile', 'karabast', '--no-auto-login', '--dry-run',
            '--workers', '4', '--workdir', 'tmp/images', '--verbose', '--locales', 'fr,en', '--from', 'resize', '--to', 'check-exists',
            '--discovery', 'PROBE', '--ffg-en-fallback', '--strict-locales', '--overwrite-downloads',
            '--max-attempts', '120', '--leader-attempts', '20', '--webp-quality', '80'
        );

        expect(commandLine.sets).toEqual(['IC27', 'TWI']);
        expect(commandLine.endpoint).toBe('http://localhost:9090');
        expect(commandLine.awsProfile).toBe('karabast');
        expect(commandLine.autoLogin).toBeFalse();
        expect(commandLine.dryRun).toBeTrue();
        expect(commandLine.workers).toBe(4);
        expect(commandLine.workdir).toBe('tmp/images');
        expect(commandLine.verbose).toBeTrue();
        expect(commandLine.locales).toEqual([CardImageLocale.English, CardImageLocale.French]);
        expect(commandLine.fromStage).toBe(CardImagesStage.Resize);
        expect(commandLine.toStage).toBe(CardImagesStage.CheckExists);
        expect(commandLine.discovery).toBe(CardDiscoveryMode.Probe);
        expect(commandLine.ffgEnglishFallback).toBeTrue();
        expect(commandLine.strictLocales).toBeTrue();
        expect(commandLine.overwriteDownloads).toBeTrue();
        expect(commandLine.maxAttempts).toBe(120);
        expect(commandLine.leaderAttempts).toBe(20);
        expect(commandLine.imageSettings).toEqual({ ...defaultImageSettings, webpQuality: 80 });
    });

    it('requires --bucket for every command, so nothing writes to production by default', function() {
        expect(usageErrorOf('run', '--set', 'IC27')).toBe('--bucket is required');
        expect(usageErrorOf('update')).toBe('--bucket is required');
    });

    it('requires --set for run', function() {
        expect(usageErrorOf('run', '--bucket', 'b')).toBe('--set is required');
    });

    it('upper-cases set codes and drops repeats', function() {
        expect(parseRun('--set', 'ic27, IC27 ,twi,').sets).toEqual(['IC27', 'TWI']);
    });

    it('rejects a set code that isn\'t letters and digits', function() {
        expect(usageErrorOf('run', '--bucket', 'b', '--set', 'IC-27')).toBe('--set \'IC-27\' isn\'t a set code (letters and digits, such as IC27)');
    });

    it('rejects a set that isn\'t in SwuSetData, for every command, since it has no card count', function() {
        const message = '--set \'WAR\' isn\'t in SwuSetData.ts. A set is added there, with its card count, when its previews start';

        expect(usageErrorOf('run', '--bucket', 'b', '--set', 'IC27,WAR')).toBe(message);
        expect(usageErrorOf('pin', '--bucket', 'b', '--set', 'WAR', '--cards', '1')).toBe(message);
    });

    describe('--locales', function() {
        it('takes all, or a list in any order with English first', function() {
            expect(parseRun('--set', 'IC27', '--locales', 'ALL').locales.length).toBe(5);
            expect(parseRun('--set', 'IC27', '--locales', 'it,de,en,de').locales).toEqual([CardImageLocale.English, CardImageLocale.Italian, CardImageLocale.German]);
        });

        it('rejects an unknown locale', function() {
            expect(usageErrorOf('run', '--bucket', 'b', '--set', 'IC27', '--locales', 'en,jp')).toBe('--locales has unknown value(s) jp (allowed: en, fr, de, es, it or all)');
        });
    });

    describe('stages', function() {
        it('refuses --from after --to, with exit code 2 like the Python script', function() {
            expect(usageErrorOf('run', '--bucket', 'b', '--set', 'IC27', '--from', 'upload', '--to', 'resize')).toBe('--from upload comes after --to resize; nothing to do');
        });

        it('rejects an unknown stage', function() {
            expect(usageErrorOf('run', '--bucket', 'b', '--set', 'IC27', '--to', 'publish'))
                .toBe('--to must be one of download, resize, truncate, fallback, check-exists, upload, got \'publish\'');
        });

        it('selects the stages between --from and --to', function() {
            expect(selectStages(CardImagesStage.Resize, CardImagesStage.Fallback)).toEqual([CardImagesStage.Resize, CardImagesStage.Truncate, CardImagesStage.Fallback]);
        });

        it('always checks what exists before uploading', function() {
            expect(selectStages(CardImagesStage.Upload, CardImagesStage.Upload)).toEqual([CardImagesStage.CheckExists, CardImagesStage.Upload]);
        });
    });

    describe('--tokens', function() {
        it('reads swudbId=tokenId pairs', function() {
            expect(parseRun('--set', 'IC27', '--tokens', 'T01=3941784506, T03=7268926664').tokens)
                .toEqual([{ swudbId: 'T01', tokenId: '3941784506' }, { swudbId: 'T03', tokenId: '7268926664' }]);
        });

        it('takes one set, since its swudb ids belong to one set', function() {
            expect(usageErrorOf('run', '--bucket', 'b', '--set', 'IC27,TWI', '--tokens', 'T01=1'))
                .toBe('--tokens takes one set, since its swudb ids belong to one set; got IC27, TWI');
        });

        it('can be pinned, but can\'t be combined with --cards', function() {
            expect(parseRun('--set', 'IC27', '--tokens', 'T01=1', '--pin').pin).toBeTrue();
            expect(usageErrorOf('run', '--bucket', 'b', '--set', 'IC27', '--tokens', 'T01=1', '--cards', '1'))
                .toBe('--cards can\'t be used with --tokens: tokens are chosen by --tokens');
        });

        it('rejects an entry without =', function() {
            expect(usageErrorOf('run', '--bucket', 'b', '--set', 'IC27', '--tokens', 'T01')).toBe('--tokens entries must be \'swudbId=tokenId\', got \'T01\'');
        });

        it('rejects an empty side', function() {
            expect(usageErrorOf('run', '--bucket', 'b', '--set', 'IC27', '--tokens', 'T01=')).toBe('--tokens entry has an empty side: \'T01=\'');
        });

        it('rejects a token id that isn\'t numeric', function() {
            expect(usageErrorOf('run', '--bucket', 'b', '--set', 'IC27', '--tokens', 'T01=abc')).toBe('--tokens the id after \'=\' must be the token\'s numeric id, got \'T01=abc\'');
        });
    });

    describe('--cards and --pin', function() {
        it('reads the cards to run and the pin', function() {
            const commandLine = parseRun('--set', 'SKY', '--cards', '22,3,22', '--pin', '--from', 'resize');

            expect(commandLine.cards).toEqual([22, 3]);
            expect(commandLine.pin).toBeTrue();
        });

        it('takes --cards for one set only', function() {
            expect(usageErrorOf('run', '--bucket', 'b', '--set', 'SKY,IC27', '--cards', '1')).toBe('--cards takes one set, got SKY, IC27');
        });

        it('refuses a card above the set\'s card count', function() {
            expect(usageErrorOf('run', '--bucket', 'b', '--set', 'SKY', '--cards', '12,268')).toBe('--cards 268 is above SKY\'s card count of 267');
        });

        it('refuses --pin without --cards or --tokens, so a whole set is never pinned by accident', function() {
            expect(usageErrorOf('run', '--bucket', 'b', '--set', 'SKY', '--pin')).toBe('--pin needs --cards or --tokens, so it never pins a whole set by accident');
        });

        it('refuses --pin in a run that doesn\'t upload, or without English', function() {
            expect(usageErrorOf('run', '--bucket', 'b', '--set', 'SKY', '--cards', '1', '--pin', '--to', 'check-exists'))
                .toBe('--pin takes effect when uploading, so the run must go on to upload');
            expect(usageErrorOf('run', '--bucket', 'b', '--set', 'SKY', '--cards', '1', '--pin', '--locales', 'fr'))
                .toBe('--pin needs en in --locales: the pin is a label on the English image');
        });
    });

    it('rejects an unknown --discovery', function() {
        expect(usageErrorOf('run', '--bucket', 'b', '--set', 'IC27', '--discovery', 'guess')).toBe('--discovery must be one of api, probe, got \'guess\'');
    });

    describe('probe limits', function() {
        it('refuses a --max-attempts below a set\'s extra leader', function() {
            expect(usageErrorOf('run', '--bucket', 'b', '--set', 'IBH', '--max-attempts', '50'))
                .toBe('--max-attempts 50 stops before IBH\'s extra leader number(s) 53. Pass at least 53, or leave it out.');
        });

        it('refuses a --max-attempts above the card count of any set in the run', function() {
            expect(usageErrorOf('run', '--bucket', 'b', '--set', 'SKY,IC27', '--max-attempts', '200'))
                .toBe('--max-attempts 200 is above IC27\'s card count of 194. It can only lower how far probing goes; the card count is in SwuSetData.ts.');
        });

        it('rejects a number that isn\'t a positive whole number', function() {
            expect(usageErrorOf('run', '--bucket', 'b', '--set', 'IC27', '--workers', '0')).toBe('--workers must be a positive whole number, got \'0\'');
            expect(usageErrorOf('run', '--bucket', 'b', '--set', 'IC27', '--max-attempts', '1.5')).toBe('--max-attempts must be a positive whole number, got \'1.5\'');
        });
    });

    describe('image settings', function() {
        it('refuses to upload images made with non-default settings', function() {
            expect(usageErrorOf('run', '--bucket', 'b', '--set', 'IC27', '--large-dimension', '500', '--top-crop', '200'))
                .toBe('--large-dimension, --top-crop make images that differ from the standard ones, so a run with them can\'t upload. Add --dry-run, or stop before uploading with --to check-exists.');
        });

        it('allows them in a dry run or a run that stops before uploading', function() {
            expect(parseRun('--set', 'IC27', '--large-dimension', '500', '--dry-run').imageSettings.largeDimension).toBe(500);
            expect(parseRun('--set', 'IC27', '--large-dimension', '500', '--to', 'check-exists').imageSettings.largeDimension).toBe(500);
        });

        it('allows the default values spelled out', function() {
            expect(parseRun('--set', 'IC27', '--large-dimension', '400').imageSettings).toEqual({ ...defaultImageSettings });
        });

        it('caps the WebP quality at 100', function() {
            expect(usageErrorOf('run', '--bucket', 'b', '--set', 'IC27', '--webp-quality', '101', '--dry-run')).toBe('--webp-quality must be between 1 and 100, got 101');
        });
    });

    describe('commands', function() {
        it('rejects an unknown command', function() {
            expect(usageErrorOf('publish', '--bucket', 'b')).toBe('Unknown command \'publish\'. Commands: run, update, full, verify, rebuild-index, restore, pin, unpin');
        });

        it('rejects a missing command or more than one', function() {
            expect(usageErrorOf('--bucket', 'b')).toBe('Expected one command (run, update, full, verify, rebuild-index, restore, pin, unpin), got none');
            expect(usageErrorOf('run', 'full', '--bucket', 'b')).toBe('Expected one command (run, update, full, verify, rebuild-index, restore, pin, unpin), got run full');
        });

        it('rejects an unknown option', function() {
            expect(usageErrorOf('run', '--bucket', 'b', '--key-prefix', 'cards/')).toBe('Unknown option \'--key-prefix\'');
        });

        it('rejects an option that belongs to another command', function() {
            expect(usageErrorOf('verify', '--bucket', 'b', '--set', 'IC27', '--locales', 'en')).toBe('--locales can\'t be used with verify');
        });

        it('reads the scheduled runs, whose sets are optional', function() {
            expect(parse('update', '--bucket', 'b', '--counts-file', 'counts.json', '--summary-file', 'summary.md', '--result-file', 'result.json')).toEqual(jasmine.objectContaining({
                command: CardImagesCommand.Update,
                sets: undefined,
                countsFile: 'counts.json',
                summaryFile: 'summary.md',
                resultFile: 'result.json',
            }));
            expect(parse('full', '--bucket', 'b', '--set', 'IC27')).toEqual(jasmine.objectContaining({ command: CardImagesCommand.Full, sets: ['IC27'] }));
        });

        it('reads verify and rebuild-index, which need sets', function() {
            expect(parse('verify', '--bucket', 'b', '--set', 'IC27,TWI')).toEqual(jasmine.objectContaining({ command: CardImagesCommand.Verify, sets: ['IC27', 'TWI'] }));
            expect(usageErrorOf('rebuild-index', '--bucket', 'b')).toBe('--set is required');
        });

        it('reads restore, with one set and a time with a time zone', function() {
            expect(parse('restore', '--bucket', 'b', '--set', 'IC27', '--before', '2026-12-01T08:00:00Z', '--cards', '3,1,3')).toEqual(jasmine.objectContaining({
                command: CardImagesCommand.Restore,
                set: 'IC27',
                before: new Date('2026-12-01T08:00:00Z'),
                cards: [3, 1],
            }));
            expect(usageErrorOf('restore', '--bucket', 'b', '--set', 'IC27,TWI', '--before', '2026-12-01T08:00:00Z')).toBe('--set takes one set for this command, got IC27, TWI');
            expect(usageErrorOf('restore', '--bucket', 'b', '--set', 'IC27', '--before', '2026-12-01'))
                .toBe('--before must be an ISO 8601 time with a time zone, such as 2026-12-01T00:00:00Z, got \'2026-12-01\'');
        });

        it('reads pin and unpin, which need cards', function() {
            expect(parse('unpin', '--bucket', 'b', '--set', 'IC27', '--cards', '22')).toEqual(jasmine.objectContaining({ command: CardImagesCommand.Unpin, set: 'IC27', cards: [22] }));
            expect(usageErrorOf('pin', '--bucket', 'b', '--set', 'IC27')).toBe('--cards is required');
            expect(usageErrorOf('pin', '--bucket', 'b', '--set', 'IC27', '--cards', '1,x')).toBe('--cards must be card numbers separated by commas, got \'1,x\'');
        });
    });
});
