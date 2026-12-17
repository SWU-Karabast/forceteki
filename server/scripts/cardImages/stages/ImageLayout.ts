import * as path from 'node:path';
import type { CardImageFace, CardImageLocale } from '../../../utils/cardImages/CardImageKeys';
import {
    CardImageFormat,
    cardImageKey,
    CardImageSize,
    cardMainFileKey,
    parseCardImageStem,
    tokenImageKey,
    tokenMainFileKey
} from '../../../utils/cardImages/CardImageKeys';
import type { IImageSettings } from '../CardImagesOptions';
import type { ITokenMapping } from '../CommandLine';
import { cardStandardDimensions, cardTruncatedDimensions, tokenStandardDimensions, tokenTruncatedDimensions } from '../processing/ImageVariants';
import type { LocalWorkdir } from '../workdir/LocalWorkdir';

/**
 * Where a run's images are kept and uploaded. Only the download stage treats cards and tokens
 * differently; every later stage works through a layout, so the two share one implementation
 * where the Python script had two.
 */

export enum ImageLayoutKind {
    Cards = 'card',
    Tokens = 'token',
}

/** One image a run handles: a card face, such as `022` or `022-base`, or a token. */
export interface ILayoutItem {

    /** The file stem: `022-base`, or a token's id. */
    stem: string;

    /** The card the face belongs to; a token has none. */
    cardNumber?: number;
    face?: CardImageFace;
}

/** A processed image: where it's kept locally and where it goes in S3. */
export interface IProcessedFile {
    locale: CardImageLocale;
    format: CardImageFormat;
    size: CardImageSize;
    path: string;
    key: string;
}

/** A downloaded source image. */
export interface ILayoutDownload {
    item: ILayoutItem;
    path: string;
}

/** A locale's downloads: the run's items, and the names of files that aren't named like an image at all. */
export interface ILayoutDownloads {
    byStem: Map<string, ILayoutDownload>;
    unrecognised: string[];
}

const sourceImageExtensions = ['.png', '.jpg', '.jpeg', '.webp'];
const processedImageExtension = '.webp';

export abstract class ImageLayout {
    public abstract readonly kind: ImageLayoutKind;
    protected readonly workdir: LocalWorkdir;
    protected readonly setCode: string;

    protected constructor(workdir: LocalWorkdir, setCode: string) {
        this.workdir = workdir;
        this.setCode = setCode;
    }

    /** Where the source images of a locale are downloaded. */
    public abstract downloadFolder(locale: CardImageLocale): string;

    /** The standard images' longest sides, largest first, matching {@link standardFiles}. */
    public abstract standardDimensions(settings: IImageSettings): number[];

    /** The truncated images' longest sides, largest first, matching {@link truncatedFiles}. */
    public abstract truncatedDimensions(settings: IImageSettings): number[];

    /** An item's standard images, largest first. The first is the one truncated images are made from. */
    public abstract standardFiles(locale: CardImageLocale, item: ILayoutItem): IProcessedFile[];
    public abstract truncatedFiles(locale: CardImageLocale, item: ILayoutItem): IProcessedFile[];

    /**
     * The S3 key of the main file of the card or token an item belongs to. The main file carries the
     * card's or token's labels, including its pin, and is uploaded after its other files.
     */
    public abstract mainFileKey(item: ILayoutItem): string;

    /** How messages name the card or token an item belongs to: a card number, or a token id. */
    public abstract owner(item: ILayoutItem): string;

    /** The name a main file is labelled with when neither its download's record nor S3's labels give one. */
    public abstract defaultName(item: ILayoutItem): string;

    public isMainFile(file: IProcessedFile, item: ILayoutItem): boolean {
        return file.key === this.mainFileKey(item);
    }

    /** The item a file stem names, or `null` if it isn't named like one. */
    protected abstract parseStem(stem: string): ILayoutItem | null;

    /** True if the run handles the item: every one, unless `--cards` or `--tokens` chose some. */
    protected abstract includes(item: ILayoutItem): boolean;

    /** The local path a source image is downloaded to. */
    public downloadPath(locale: CardImageLocale, item: ILayoutItem): string {
        return path.join(this.downloadFolder(locale), `${item.stem}.png`);
    }

    /** Every processed image of an item: the standard ones, then the truncated ones. */
    public processedFiles(locale: CardImageLocale, item: ILayoutItem): IProcessedFile[] {
        return [...this.standardFiles(locale, item), ...this.truncatedFiles(locale, item)];
    }

    /** The processed image in another locale that matches one: the same item, format and size. */
    public counterpartIn(locale: CardImageLocale, file: IProcessedFile, item: ILayoutItem): IProcessedFile {
        return this.processedFiles(locale, item).find((candidate) => candidate.format === file.format && candidate.size === file.size);
    }

    /** The run's source images in a locale. */
    public async listDownloadsAsync(locale: CardImageLocale): Promise<ILayoutDownloads> {
        const folder = this.downloadFolder(locale);
        const result: ILayoutDownloads = { byStem: new Map(), unrecognised: [] };
        for (const fileName of await this.workdir.listFilesAsync(folder, sourceImageExtensions)) {
            const item = this.parseStem(path.parse(fileName).name);
            if (!item) {
                result.unrecognised.push(fileName);
            } else if (this.includes(item) && !result.byStem.has(item.stem)) {
                result.byStem.set(item.stem, { item, path: path.join(folder, fileName) });
            }
        }

        return result;
    }

    /** The run's items that have a standard large image in a locale: the ones truncated images are made from. */
    public listStandardItemsAsync(locale: CardImageLocale): Promise<ILayoutItem[]> {
        return this.listItemsAsync([path.dirname(this.standardFiles(locale, this.sampleItem())[0].path)]);
    }

    /** The run's items that have any processed image in a locale. */
    public listProcessedItemsAsync(locale: CardImageLocale): Promise<ILayoutItem[]> {
        const folders = new Set(this.processedFiles(locale, this.sampleItem()).map((file) => path.dirname(file.path)));
        return this.listItemsAsync(Array.from(folders));
    }

    /** An item whose files show where each kind of processed image is kept. */
    protected abstract sampleItem(): ILayoutItem;

    private async listItemsAsync(folders: readonly string[]): Promise<ILayoutItem[]> {
        const items = new Map<string, ILayoutItem>();
        for (const folder of folders) {
            for (const fileName of await this.workdir.listFilesAsync(folder, [processedImageExtension])) {
                const item = this.parseStem(path.parse(fileName).name);
                if (item && this.includes(item)) {
                    items.set(item.stem, item);
                }
            }
        }

        return Array.from(items.values()).sort((a, b) => a.stem.localeCompare(b.stem));
    }
}

/** A set's cards: four images per face and locale, keyed `cards/{SET}/{locale}/{format}/{size}/{stem}.webp`. */
export class CardImageLayout extends ImageLayout {
    public readonly kind = ImageLayoutKind.Cards;
    private readonly cards?: ReadonlySet<number>;

    /** @param cards Only these cards (`--cards`); every card when absent. */
    public constructor(workdir: LocalWorkdir, setCode: string, cards?: readonly number[]) {
        super(workdir, setCode);
        this.cards = cards ? new Set(cards) : undefined;
    }

    public downloadFolder(locale: CardImageLocale): string {
        return this.workdir.cardDownloadFolder(this.setCode, locale);
    }

    public standardDimensions(settings: IImageSettings): number[] {
        return cardStandardDimensions(settings);
    }

    public truncatedDimensions(settings: IImageSettings): number[] {
        return cardTruncatedDimensions(settings);
    }

    public standardFiles(locale: CardImageLocale, item: ILayoutItem): IProcessedFile[] {
        return [CardImageSize.Large, CardImageSize.Small].map((size) => this.file(locale, CardImageFormat.Standard, size, item));
    }

    public truncatedFiles(locale: CardImageLocale, item: ILayoutItem): IProcessedFile[] {
        return [CardImageSize.Large, CardImageSize.Small].map((size) => this.file(locale, CardImageFormat.Truncated, size, item));
    }

    public mainFileKey(item: ILayoutItem): string {
        return cardMainFileKey(this.setCode, item.cardNumber);
    }

    public owner(item: ILayoutItem): string {
        return String(item.cardNumber);
    }

    /** A card found by probing has no name until a run that uses swudb's API gives it one. */
    public defaultName(): string {
        return '';
    }

    protected parseStem(stem: string): ILayoutItem | null {
        const parts = parseCardImageStem(stem);
        return parts ? { stem, ...parts } : null;
    }

    protected includes(item: ILayoutItem): boolean {
        return !this.cards || this.cards.has(item.cardNumber);
    }

    protected sampleItem(): ILayoutItem {
        return this.parseStem('001');
    }

    private file(locale: CardImageLocale, format: CardImageFormat, size: CardImageSize, item: ILayoutItem): IProcessedFile {
        const location = { setCode: this.setCode, locale, format, size, cardNumber: item.cardNumber, face: item.face };
        return { locale, format, size, path: this.workdir.cardImagePath(location), key: cardImageKey(location) };
    }
}

/** A token run's tokens: a standard and a truncated image per locale, keyed `cards/_tokens/{locale}/{format}/{id}.webp`. */
export class TokenImageLayout extends ImageLayout {
    public readonly kind = ImageLayoutKind.Tokens;
    private readonly swudbIds: ReadonlyMap<string, string>;

    /** @param tokens The `--tokens` mapping; only those tokens are handled, as in the Python script. */
    public constructor(workdir: LocalWorkdir, setCode: string, tokens: readonly ITokenMapping[]) {
        super(workdir, setCode);
        this.swudbIds = new Map(tokens.map((token) => [token.tokenId, token.swudbId]));
    }

    public downloadFolder(locale: CardImageLocale): string {
        return this.workdir.tokenDownloadFolder(this.setCode, locale);
    }

    public standardDimensions(settings: IImageSettings): number[] {
        return tokenStandardDimensions(settings);
    }

    public truncatedDimensions(settings: IImageSettings): number[] {
        return tokenTruncatedDimensions(settings);
    }

    public standardFiles(locale: CardImageLocale, item: ILayoutItem): IProcessedFile[] {
        return [this.file(locale, CardImageFormat.Standard, item)];
    }

    public truncatedFiles(locale: CardImageLocale, item: ILayoutItem): IProcessedFile[] {
        return [this.file(locale, CardImageFormat.Truncated, item)];
    }

    public mainFileKey(item: ILayoutItem): string {
        return tokenMainFileKey(item.stem);
    }

    public owner(item: ILayoutItem): string {
        return item.stem;
    }

    /** Token mode looks up no names, so a token is labelled with its swudb id, such as `T01`. */
    public defaultName(item: ILayoutItem): string {
        return this.swudbIds.get(item.stem);
    }

    protected parseStem(stem: string): ILayoutItem | null {
        return (/^\d+$/).test(stem) ? { stem } : null;
    }

    protected includes(item: ILayoutItem): boolean {
        return this.swudbIds.has(item.stem);
    }

    protected sampleItem(): ILayoutItem {
        return { stem: '1' };
    }

    /** Tokens have one size of each format; it is recorded as large. */
    private file(locale: CardImageLocale, format: CardImageFormat, item: ILayoutItem): IProcessedFile {
        return {
            locale,
            format,
            size: CardImageSize.Large,
            path: this.workdir.tokenImagePath(this.setCode, locale, format, item.stem),
            key: tokenImageKey(item.stem, locale, format),
        };
    }
}
