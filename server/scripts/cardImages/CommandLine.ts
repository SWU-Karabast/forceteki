import type { ParseArgsOptionsConfig } from 'node:util';
import { parseArgs } from 'node:util';
import { z } from 'zod';
import { EnumHelpers } from '../../game/core/utils/EnumHelpers';
import { CardImageLocale, isCardImageSetCode } from '../../utils/cardImages/CardImageKeys';
import { getCardImageSetConfig, hasCardImageSetConfig } from '../../utils/cardImages/CardImageSetConfig';
import { CardImagesUsageError } from './CardImagesErrors';
import type { IImageSettings } from './CardImagesOptions';
import {
    allCardImageLocales,
    CardDiscoveryMode,
    CardImagesCommand,
    CardImagesStage,
    cardImagesStageOrder,
    defaultImageSettings,
    defaultWorkdir,
    defaultWorkerCount
} from './CardImagesOptions';
import { resolveSetConfig } from './RunConfig';

/**
 * The card-image tool's command line: `npm run card-images -- <command> [options]`.
 *
 * Every command and its options are defined here, including commands whose work arrives in later
 * pull requests, so the scheduled workflow can be written against the final command line.
 */

/** Options every command takes. */
export interface ICommonCommandLine {

    /** The S3 bucket to read and write. Required, so a test run can't reach production by accident. */
    bucket: string;

    /** An S3-compatible endpoint, such as a local S3Mock. Credentials aren't checked when it's set. */
    endpoint?: string;
    awsProfile?: string;

    /** Offer `aws sso login` when the SSO session has expired. */
    autoLogin: boolean;

    /** Plan the work and report it, but write nothing to S3. */
    dryRun: boolean;
    workers: number;

    /** The local folder for downloads and processed images. */
    workdir: string;
    verbose: boolean;
}

/** A token to process in `run --tokens`: its id on swudb, and the numeric id its S3 key and FFG lookup use. */
export interface ITokenMapping {
    swudbId: string;
    tokenId: string;
}

export interface IRunCommandLine extends ICommonCommandLine {
    command: CardImagesCommand.Run;
    sets: string[];
    locales: CardImageLocale[];
    fromStage: CardImagesStage;
    toStage: CardImagesStage;

    /** Token mode: process these tokens instead of the sets' cards. */
    tokens?: ITokenMapping[];

    /** Only these cards of the (single) set. Naming a pinned card is how it gets processed again. */
    cards?: number[];

    /**
     * Pin the cards named in {@link cards}, or the tokens in {@link tokens}, in the same upload as their
     * images. Every token run names its tokens, so for tokens this is also how a pinned one is replaced.
     */
    pin: boolean;
    discovery: CardDiscoveryMode;
    ffgEnglishFallback: boolean;
    strictLocales: boolean;
    overwriteDownloads: boolean;
    maxAttempts?: number;
    leaderAttempts?: number;
    imageSettings: IImageSettings;
}

/** The scheduled runs. Without `--set` they handle the sets in preview. */
export interface IScheduledRunCommandLine extends ICommonCommandLine {
    command: CardImagesCommand.Update | CardImagesCommand.Full;
    sets?: string[];

    /** Where to write each set's revealed-card count, for the workflow's next check. */
    countsFile?: string;

    /** Where to write the run's Markdown summary, such as `$GITHUB_STEP_SUMMARY`. */
    summaryFile?: string;

    /** Where to write the run's result as JSON. */
    resultFile?: string;
}

export interface ISetMaintenanceCommandLine extends ICommonCommandLine {
    command: CardImagesCommand.Verify | CardImagesCommand.RebuildIndex;
    sets: string[];
}

export interface IRestoreCommandLine extends ICommonCommandLine {
    command: CardImagesCommand.Restore;
    set: string;

    /** Restore the newest version of each file written before this time. */
    before: Date;

    /** Only these cards; the whole set when absent. */
    cards?: number[];
}

export interface IPinCommandLine extends ICommonCommandLine {
    command: CardImagesCommand.Pin | CardImagesCommand.Unpin;
    set: string;
    cards: number[];
}

export type CardImagesCommandLine =
  | IRunCommandLine
  | IScheduledRunCommandLine
  | ISetMaintenanceCommandLine
  | IRestoreCommandLine
  | IPinCommandLine;

const optionDefinitions = {
    bucket: { type: 'string' },
    endpoint: { type: 'string' },
    'aws-profile': { type: 'string' },
    'no-auto-login': { type: 'boolean' },
    'dry-run': { type: 'boolean' },
    workers: { type: 'string' },
    workdir: { type: 'string' },
    verbose: { type: 'boolean' },
    help: { type: 'boolean', short: 'h' },
    set: { type: 'string' },
    locales: { type: 'string' },
    from: { type: 'string' },
    to: { type: 'string' },
    tokens: { type: 'string' },
    'ffg-en-fallback': { type: 'boolean' },
    'strict-locales': { type: 'boolean' },
    'overwrite-downloads': { type: 'boolean' },
    pin: { type: 'boolean' },
    discovery: { type: 'string' },
    'max-attempts': { type: 'string' },
    'leader-attempts': { type: 'string' },
    'large-dimension': { type: 'string' },
    'small-dimension': { type: 'string' },
    'trunc-large-dimension': { type: 'string' },
    'trunc-small-dimension': { type: 'string' },
    'top-crop': { type: 'string' },
    'bottom-crop': { type: 'string' },
    'webp-quality': { type: 'string' },
    cards: { type: 'string' },
    before: { type: 'string' },
    'counts-file': { type: 'string' },
    'summary-file': { type: 'string' },
    'result-file': { type: 'string' },
} as const satisfies ParseArgsOptionsConfig;

type OptionName = keyof typeof optionDefinitions;
type OptionValues = Partial<Record<OptionName, string | boolean>>;

/** The options that change image settings, and the setting each one changes. */
const imageSettingOptions: readonly (readonly [OptionName, keyof IImageSettings])[] = [
    ['large-dimension', 'largeDimension'],
    ['small-dimension', 'smallDimension'],
    ['trunc-large-dimension', 'truncatedLargeDimension'],
    ['trunc-small-dimension', 'truncatedSmallDimension'],
    ['top-crop', 'topCrop'],
    ['bottom-crop', 'bottomCrop'],
    ['webp-quality', 'webpQuality'],
];

const commonOptions: readonly OptionName[] = ['bucket', 'endpoint', 'aws-profile', 'no-auto-login', 'dry-run', 'workers', 'workdir', 'verbose'];
const scheduledRunOptions: readonly OptionName[] = [...commonOptions, 'set', 'counts-file', 'summary-file', 'result-file'];
const pinOptions: readonly OptionName[] = [...commonOptions, 'set', 'cards'];

const optionsByCommand = new Map<CardImagesCommand, readonly OptionName[]>([
    [CardImagesCommand.Run, [
        ...commonOptions, 'set', 'locales', 'from', 'to', 'tokens', 'cards', 'pin', 'discovery', 'ffg-en-fallback', 'strict-locales',
        'overwrite-downloads', 'max-attempts', 'leader-attempts', ...imageSettingOptions.map(([option]) => option),
    ]],
    [CardImagesCommand.Update, scheduledRunOptions],
    [CardImagesCommand.Full, scheduledRunOptions],
    [CardImagesCommand.Verify, [...commonOptions, 'set']],
    [CardImagesCommand.RebuildIndex, [...commonOptions, 'set']],
    [CardImagesCommand.Restore, [...commonOptions, 'set', 'before', 'cards']],
    [CardImagesCommand.Pin, pinOptions],
    [CardImagesCommand.Unpin, pinOptions],
]);

const maxWebpQuality = 100;
const isoTimeSchema = z.iso.datetime({ offset: true });

export const cardImagesUsage = `Usage: npm run card-images -- <command> [options]

Commands:
  run            Run the pipeline stages for named sets (--set), as the Python script does
  update         Scheduled update run: new cards in the sets being previewed
  full           Scheduled full run: re-check every revealed card's images
  verify         Check that each card's files carry matching labels
  rebuild-index  Rebuild a set's card-status index from the images' labels
  restore        Copy back a set's images from before a given time (--before)
  pin, unpin     Mark cards or tokens as corrected by hand, or clear the mark

Every command:
  --bucket NAME          S3 bucket (required)
  --endpoint URL         S3-compatible endpoint, such as http://localhost:9090 for S3Mock
  --aws-profile NAME     AWS profile to use
  --no-auto-login        Don't offer 'aws sso login' when the SSO session has expired
  --dry-run              Plan the work but write nothing to S3
  --workers N            Parallel downloads, image jobs and uploads (default ${defaultWorkerCount})
  --workdir PATH         Local folder for downloads and processed images (default ${defaultWorkdir})
  --verbose              Log each file

run:
  --set A,B              Sets to process, one after another (required)
  --locales all|en,fr    Locales (default all)
  --from STAGE, --to STAGE
                         Stages to run: ${cardImagesStageOrder.join(', ')}
  --tokens T01=123,...   Token mode: swudbId=tokenId pairs, for one set. Pinned tokens are skipped unless --pin is given
  --cards 1,2            Only these cards, for one set. Pinned cards are skipped unless named here
  --pin                  Pin the cards named by --cards, or the tokens, so later runs leave them alone
  --discovery api|probe  Find revealed cards with swudb's API (default; probes if it fails) or by probing
  --ffg-en-fallback      Fill English images swudb lacks from FFG
  --strict-locales       Exit with code 3 instead of copying English images into other locales
  --overwrite-downloads  Download again even when a local copy exists
  --max-attempts N       Highest card number to probe, up to the set's card count (default: its card count)
  --leader-attempts N    Probe card numbers up to N for a second leader face
  --large-dimension N, --small-dimension N, --trunc-large-dimension N, --trunc-small-dimension N,
  --top-crop N, --bottom-crop N, --webp-quality N
                         Image settings, for local experiments: a run with non-default settings can't upload

update, full:      [--set A,B] [--counts-file PATH] [--summary-file PATH] [--result-file PATH]
verify, rebuild-index:  --set A,B
restore:           --set A --before 2026-12-01T00:00:00Z [--cards 1,2]
pin, unpin:        --set A --cards 1,2`;

/**
 * Reads the command line, or returns `null` when it asks for help. Throws {@link CardImagesUsageError}
 * for anything invalid, before any work is done.
 * @param argv The arguments after the script name.
 */
export function parseCommandLine(argv: readonly string[]): CardImagesCommandLine | null {
    let parsed: { values: OptionValues; positionals: string[] };
    try {
        parsed = parseArgs({ args: [...argv], options: optionDefinitions, strict: true, allowPositionals: true });
    } catch (error) {
        throw new CardImagesUsageError(firstSentence((error as Error).message));
    }

    if (parsed.values.help || argv.length === 0) {
        return null;
    }

    if (parsed.positionals.length !== 1) {
        throw new CardImagesUsageError(`Expected one command (${Object.values(CardImagesCommand).join(', ')}), got ${parsed.positionals.length === 0 ? 'none' : parsed.positionals.join(' ')}`);
    }

    const commandName = parsed.positionals[0];
    if (!EnumHelpers.isEnumValue(commandName, CardImagesCommand)) {
        throw new CardImagesUsageError(`Unknown command '${commandName}'. Commands: ${Object.values(CardImagesCommand).join(', ')}`);
    }

    const command = commandName as CardImagesCommand;

    const allowedOptions = new Set(optionsByCommand.get(command));
    const misplacedOption = (Object.keys(parsed.values) as OptionName[]).find((option) => !allowedOptions.has(option));
    if (misplacedOption) {
        throw new CardImagesUsageError(`--${misplacedOption} can't be used with ${command}`);
    }

    const options = new OptionReader(parsed.values);
    const common = readCommonOptions(options);

    switch (command) {
        case CardImagesCommand.Run:
            return readRunCommandLine(options, common);
        case CardImagesCommand.Update:
        case CardImagesCommand.Full:
            return {
                ...common,
                command,
                sets: options.setCodes('set'),
                countsFile: options.text('counts-file'),
                summaryFile: options.text('summary-file'),
                resultFile: options.text('result-file'),
            };
        case CardImagesCommand.Verify:
        case CardImagesCommand.RebuildIndex:
            return { ...common, command, sets: options.requiredSetCodes('set') };
        case CardImagesCommand.Restore:
            return {
                ...common,
                command,
                set: options.singleSetCode('set'),
                before: options.requiredTime('before'),
                cards: options.cardNumbers('cards'),
            };
        case CardImagesCommand.Pin:
        case CardImagesCommand.Unpin:
            return { ...common, command, set: options.singleSetCode('set'), cards: options.requiredCardNumbers('cards') };
        default:
            throw new CardImagesUsageError(`Unknown command '${command}'`);
    }
}

/** The stages a run executes, in order. Uploading needs the upload plan, so `upload` always brings `check-exists` with it. */
export function selectStages(fromStage: CardImagesStage, toStage: CardImagesStage): CardImagesStage[] {
    const first = cardImagesStageOrder.indexOf(fromStage);
    const last = cardImagesStageOrder.indexOf(toStage);
    const selected = cardImagesStageOrder.slice(first, last + 1);
    if (selected.includes(CardImagesStage.Upload) && !selected.includes(CardImagesStage.CheckExists)) {
        selected.splice(selected.indexOf(CardImagesStage.Upload), 0, CardImagesStage.CheckExists);
    }

    return selected;
}

function readCommonOptions(options: OptionReader): ICommonCommandLine {
    return {
        bucket: options.requiredText('bucket'),
        endpoint: options.text('endpoint'),
        awsProfile: options.text('aws-profile'),
        autoLogin: !options.flag('no-auto-login'),
        dryRun: options.flag('dry-run'),
        workers: options.positiveInteger('workers') ?? defaultWorkerCount,
        workdir: options.text('workdir') ?? defaultWorkdir,
        verbose: options.flag('verbose'),
    };
}

function readRunCommandLine(options: OptionReader, common: ICommonCommandLine): IRunCommandLine {
    const fromStage = options.stage('from') ?? CardImagesStage.Download;
    const toStage = options.stage('to') ?? CardImagesStage.Upload;
    if (cardImagesStageOrder.indexOf(fromStage) > cardImagesStageOrder.indexOf(toStage)) {
        throw new CardImagesUsageError(`--from ${fromStage} comes after --to ${toStage}; nothing to do`);
    }

    const sets = options.requiredSetCodes('set');
    const maxAttempts = options.positiveInteger('max-attempts');
    const leaderAttempts = options.positiveInteger('leader-attempts');
    for (const setCode of sets) {
        resolveSetConfig(setCode, { maxAttempts, leaderAttempts });
    }

    const tokens = options.tokens('tokens');
    const cards = options.cardNumbers('cards');
    const pin = options.flag('pin');
    if (tokens && sets.length > 1) {
        throw new CardImagesUsageError(`--tokens takes one set, since its swudb ids belong to one set; got ${sets.join(', ')}`);
    }
    if (tokens && cards) {
        throw new CardImagesUsageError('--cards can\'t be used with --tokens: tokens are chosen by --tokens');
    }
    if (cards && sets.length > 1) {
        throw new CardImagesUsageError(`--cards takes one set, got ${sets.join(', ')}`);
    }
    if (pin && !cards && !tokens) {
        throw new CardImagesUsageError('--pin needs --cards or --tokens, so it never pins a whole set by accident');
    }
    if (pin && toStage !== CardImagesStage.Upload) {
        throw new CardImagesUsageError('--pin takes effect when uploading, so the run must go on to upload');
    }

    const locales = options.locales('locales');
    if (pin && !locales.includes(CardImageLocale.English)) {
        throw new CardImagesUsageError('--pin needs en in --locales: the pin is a label on the English image');
    }

    const cardCount = getCardImageSetConfig(sets[0]).cardCount;
    const beyondCount = cards?.filter((cardNumber) => cardNumber > cardCount) ?? [];
    if (beyondCount.length > 0) {
        throw new CardImagesUsageError(`--cards ${beyondCount.join(', ')} is above ${sets[0]}'s card count of ${cardCount}`);
    }

    const imageSettings = readImageSettings(options);
    const changedSettings = imageSettingOptions
        .filter(([, setting]) => imageSettings[setting] !== defaultImageSettings[setting])
        .map(([option]) => `--${option}`);

    if (changedSettings.length > 0 && toStage === CardImagesStage.Upload && !common.dryRun) {
        throw new CardImagesUsageError(
            `${changedSettings.join(', ')} make images that differ from the standard ones, so a run with them can't upload. ` +
            'Add --dry-run, or stop before uploading with --to check-exists.'
        );
    }

    return {
        ...common,
        command: CardImagesCommand.Run,
        sets,
        locales,
        fromStage,
        toStage,
        tokens,
        cards,
        pin,
        discovery: options.discovery('discovery'),
        ffgEnglishFallback: options.flag('ffg-en-fallback'),
        strictLocales: options.flag('strict-locales'),
        overwriteDownloads: options.flag('overwrite-downloads'),
        maxAttempts,
        leaderAttempts,
        imageSettings,
    };
}

function readImageSettings(options: OptionReader): IImageSettings {
    const settings: IImageSettings = { ...defaultImageSettings };
    for (const [option, setting] of imageSettingOptions) {
        settings[setting] = options.positiveInteger(option) ?? settings[setting];
    }

    if (settings.webpQuality > maxWebpQuality) {
        throw new CardImagesUsageError(`--webp-quality must be between 1 and ${maxWebpQuality}, got ${settings.webpQuality}`);
    }

    return settings;
}

/** Node's parse errors continue with advice about positional arguments that doesn't apply here. */
function firstSentence(message: string): string {
    const end = message.indexOf('. ');
    return end === -1 ? message : message.slice(0, end);
}

/** Reads and validates option values, raising a usage error that names the option. */
class OptionReader {
    private readonly values: OptionValues;

    public constructor(values: OptionValues) {
        this.values = values;
    }

    public flag(option: OptionName): boolean {
        return this.values[option] === true;
    }

    public text(option: OptionName): string | undefined {
        const value = this.values[option];
        if (value === undefined) {
            return undefined;
        }

        const trimmed = String(value).trim();
        if (trimmed === '') {
            throw new CardImagesUsageError(`--${option} needs a value`);
        }

        return trimmed;
    }

    public requiredText(option: OptionName): string {
        return this.text(option) ?? this.fail(option, 'is required');
    }

    public positiveInteger(option: OptionName): number | undefined {
        const value = this.text(option);
        if (value === undefined) {
            return undefined;
        }

        if (!(/^\d+$/).test(value) || Number(value) < 1) {
            this.fail(option, `must be a positive whole number, got '${value}'`);
        }

        return Number(value);
    }

    public stage(option: OptionName): CardImagesStage | undefined {
        const value = this.text(option);
        if (value !== undefined && !EnumHelpers.isEnumValue(value, CardImagesStage)) {
            this.fail(option, `must be one of ${cardImagesStageOrder.join(', ')}, got '${value}'`);
        }

        return value as CardImagesStage | undefined;
    }

    public discovery(option: OptionName): CardDiscoveryMode {
        const value = this.text(option)?.toLowerCase();
        if (value !== undefined && !EnumHelpers.isEnumValue(value, CardDiscoveryMode)) {
            this.fail(option, `must be one of ${Object.values(CardDiscoveryMode).join(', ')}, got '${value}'`);
        }

        return (value as CardDiscoveryMode | undefined) ?? CardDiscoveryMode.Api;
    }

    /** Comma-separated set codes, upper-cased, without repeats. */
    public setCodes(option: OptionName): string[] | undefined {
        const value = this.text(option);
        if (value === undefined) {
            return undefined;
        }

        const codes = Array.from(new Set(value.split(',').map((code) => code.trim().toUpperCase())
            .filter((code) => code !== '')));

        if (codes.length === 0) {
            this.fail(option, 'must name at least one set');
        }

        const invalid = codes.find((code) => !isCardImageSetCode(code));
        if (invalid) {
            this.fail(option, `'${invalid}' isn't a set code (letters and digits, such as IC27)`);
        }

        const unknown = codes.find((code) => !hasCardImageSetConfig(code));
        if (unknown) {
            this.fail(option, `'${unknown}' isn't in SwuSetData.ts. A set is added there, with its card count, when its previews start`);
        }

        return codes;
    }

    public requiredSetCodes(option: OptionName): string[] {
        return this.setCodes(option) ?? this.fail(option, 'is required');
    }

    public singleSetCode(option: OptionName): string {
        const codes = this.requiredSetCodes(option);
        if (codes.length > 1) {
            this.fail(option, `takes one set for this command, got ${codes.join(', ')}`);
        }

        return codes[0];
    }

    /** `all` or a comma-separated list. English comes first when present, since the other locales fall back to it. */
    public locales(option: OptionName): CardImageLocale[] {
        const value = this.text(option)?.toLowerCase();
        if (value === undefined || value === 'all') {
            return [...allCardImageLocales];
        }

        const requested = Array.from(new Set(value.split(',').map((locale) => locale.trim())
            .filter((locale) => locale !== '')));

        const unknown = requested.filter((locale) => !(allCardImageLocales as readonly string[]).includes(locale));
        if (unknown.length > 0) {
            this.fail(option, `has unknown value(s) ${unknown.join(', ')} (allowed: ${allCardImageLocales.join(', ')} or all)`);
        }

        const locales = requested as CardImageLocale[];
        return locales.sort((a, b) => Number(b === allCardImageLocales[0]) - Number(a === allCardImageLocales[0]));
    }

    /** Comma-separated card numbers, without repeats. */
    public cardNumbers(option: OptionName): number[] | undefined {
        const value = this.text(option);
        if (value === undefined) {
            return undefined;
        }

        const numbers = value.split(',').map((part) => part.trim())
            .filter((part) => part !== '');

        const invalid = numbers.find((part) => !(/^\d+$/).test(part) || Number(part) < 1);
        if (invalid !== undefined || numbers.length === 0) {
            this.fail(option, `must be card numbers separated by commas, got '${value}'`);
        }

        return Array.from(new Set(numbers.map(Number)));
    }

    public requiredCardNumbers(option: OptionName): number[] {
        return this.cardNumbers(option) ?? this.fail(option, 'is required');
    }

    public requiredTime(option: OptionName): Date {
        const value = this.requiredText(option);
        if (!isoTimeSchema.safeParse(value).success) {
            this.fail(option, `must be an ISO 8601 time with a time zone, such as 2026-12-01T00:00:00Z, got '${value}'`);
        }

        return new Date(value);
    }

    /** `swudbId=tokenId` pairs, such as `T01=3941784506,T03=7268926664`. */
    public tokens(option: OptionName): ITokenMapping[] | undefined {
        const value = this.text(option);
        if (value === undefined) {
            return undefined;
        }

        const mappings: ITokenMapping[] = [];
        for (const entry of value.split(',').map((part) => part.trim())
            .filter((part) => part !== '')) {
            const separator = entry.indexOf('=');
            if (separator === -1) {
                this.fail(option, `entries must be 'swudbId=tokenId', got '${entry}'`);
            }

            const swudbId = entry.slice(0, separator).trim();
            const tokenId = entry.slice(separator + 1).trim();
            if (swudbId === '' || tokenId === '') {
                this.fail(option, `entry has an empty side: '${entry}'`);
            }

            if (!(/^\d+$/).test(tokenId)) {
                this.fail(option, `the id after '=' must be the token's numeric id, got '${entry}'`);
            }

            mappings.push({ swudbId, tokenId });
        }

        if (mappings.length === 0) {
            this.fail(option, 'needs at least one swudbId=tokenId pair');
        }

        return mappings;
    }

    private fail(option: OptionName, problem: string): never {
        throw new CardImagesUsageError(`--${option} ${problem}`);
    }
}
