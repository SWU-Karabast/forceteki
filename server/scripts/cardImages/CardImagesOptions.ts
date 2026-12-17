import { CardImageLocale } from '../../utils/cardImages/CardImageKeys';

/**
 * The card-image tool's commands, settings and defaults. The defaults are the Python pipeline's
 * (`forceteki-client/images-scripts/process_cards.py`), which this tool replaces.
 */

export enum CardImagesCommand {

    /** Runs the pipeline stages for named sets, as the Python script does. */
    Run = 'run',

    /** The scheduled update run: new cards only, in the sets being previewed. */
    Update = 'update',

    /** The daily full run: re-checks every revealed card's images and FFG's localized images. */
    Full = 'full',

    /** Checks that each card's files carry matching labels. */
    Verify = 'verify',

    /** Rebuilds a set's card-status index from the images' labels. */
    RebuildIndex = 'rebuild-index',

    /** Copies back the versions of a set's images from before a given time. */
    Restore = 'restore',

    /** Marks cards as corrected by hand, so scheduled runs leave them alone. */
    Pin = 'pin',

    /** Clears the mark {@link Pin} sets. */
    Unpin = 'unpin',
}

/** The stages of a `run`, in the order they run (see {@link cardImagesStageOrder}). */
export enum CardImagesStage {
    Download = 'download',
    Resize = 'resize',
    Truncate = 'truncate',
    Fallback = 'fallback',
    CheckExists = 'check-exists',
    Upload = 'upload',
}

export const cardImagesStageOrder: readonly CardImagesStage[] = [
    CardImagesStage.Download,
    CardImagesStage.Resize,
    CardImagesStage.Truncate,
    CardImagesStage.Fallback,
    CardImagesStage.CheckExists,
    CardImagesStage.Upload,
];

/** How a `run` finds a set's revealed cards on swudb. */
export enum CardDiscoveryMode {

    /** swudb's API lists the cards, with their names; if the API fails, the run probes image URLs instead. */
    Api = 'api',

    /** Probe image URLs from card 1 up, as the Python script does. Finds no names. */
    Probe = 'probe',
}

/** The Content-Type every uploaded image has. */
export const cardImageContentType = 'image/webp';

/** The tool's exit codes, which match the Python script's. */
export enum CardImagesExitCode {
    Success = 0,

    /** The command failed while it ran. Work it finished before failing stays done. */
    Failed = 1,

    /** Nothing was done: the command line is invalid, or the AWS credentials don't work. */
    StartupFailed = 2,

    /** `--strict-locales` found a locale that would have been given English copies. */
    StrictLocales = 3,
}

/** Sizes and quality of the processed images. */
export interface IImageSettings {

    /** Longest side of the standard large image, in pixels. */
    largeDimension: number;

    /** Longest side of the standard small image. */
    smallDimension: number;

    /** Longest side of the truncated large image. */
    truncatedLargeDimension: number;

    /** Longest side of the truncated small image. */
    truncatedSmallDimension: number;

    /** Rows kept from the top of the standard large image for a truncated image. */
    topCrop: number;

    /** Rows kept from the bottom of the standard large image for a truncated image. */
    bottomCrop: number;

    /** WebP quality, 1 to 100. */
    webpQuality: number;
}

export const defaultImageSettings: Readonly<IImageSettings> = {
    largeDimension: 400,
    smallDimension: 200,
    truncatedLargeDimension: 180,
    truncatedSmallDimension: 100,
    topCrop: 255,
    bottomCrop: 32,
    webpQuality: 90,
};

/** How requests to swudb and FFG are made. */
export interface ISourceHttpSettings {

    /** Attempts per request, counting the first. */
    attempts: number;

    /** Pause before a retry: this much, plus a random part of up to {@link retryJitterMs}. */
    retryBaseDelayMs: number;
    retryJitterMs: number;

    /** Limit on one attempt, including reading the whole response. */
    timeoutMs: number;
    userAgent: string;
}

export const defaultSourceHttpSettings: Readonly<ISourceHttpSettings> = {
    attempts: 3,
    retryBaseDelayMs: 1000,
    retryJitterMs: 2000,
    timeoutMs: 10_000,
    userAgent: 'Karabast card images (+https://github.com/SWU-Karabast/forceteki)',
};

/** Where card images and card lists come from. */
export const cardImageSourceUrls = {

    /** swudb's image root. Image paths from swudb's API (`/cards/IC27/001.png`) are relative to it. */
    swudbImages: 'https://swudb.com/images',

    /** swudb's undocumented JSON API, which its own pages use. */
    swudbApi: 'https://swudb.com/api/card',

    /** The FFG card database, the source of localized images. */
    ffgApi: 'https://admin.starwarsunlimited.com/api/cards',
} as const;

/** Cards per page when reading the FFG card database. */
export const ffgPageSize = 100;

/** Cache-Control for uploaded images: a week while a set is in preview, when images still change, and a year after. */
export enum CardImageCacheControl {
    Preview = 'public, max-age=604800, immutable',
    Released = 'public, max-age=31536000, immutable',
}

export const defaultWorkerCount = 8;

/** The local working folder for downloads and processed images, relative to the current directory. */
export const defaultWorkdir = 'card-images';

/** Every locale, in the order the tool processes them: English first, since the others fall back to it. */
export const allCardImageLocales: readonly CardImageLocale[] = [
    CardImageLocale.English,
    CardImageLocale.French,
    CardImageLocale.German,
    CardImageLocale.Spanish,
    CardImageLocale.Italian,
];
