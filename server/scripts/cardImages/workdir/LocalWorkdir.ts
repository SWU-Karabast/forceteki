import { randomUUID } from 'node:crypto';
import type { Dirent } from 'node:fs';
import { promises as fs } from 'node:fs';
import * as path from 'node:path';
import type { CardImageFace, CardImageFormat, CardImageLocale, CardImageSize, ICardImageLocation } from '../../../utils/cardImages/CardImageKeys';
import { cardImageStem, isCardImageSetCode } from '../../../utils/cardImages/CardImageKeys';

/**
 * The local working folder, laid out exactly like the Python script's `card-images/` folder, so an
 * existing Python cache can be used with `--workdir` and the two pipelines' output can be compared
 * file by file:
 *
 * ```
 * downloaded/{SET}/{locale}/{stem}.png                       a card's source image
 * downloaded/{SET}/{locale}/{stem}.source.json               where that image came from (see SourceRecord.ts)
 * downloaded/T{SET}/{locale}/{tokenId}.png                   a token's source image
 * processed/{SET}/{locale}/{format}/{size}/{stem}.webp       a processed card image, as uploaded
 * processed/T{SET}/{locale}/{format}/{tokenId}.webp          a processed token image (no size split)
 * ```
 *
 * Source images keep the `.png` name whatever format they arrive in, as the Python script's do. To
 * correct a card by hand, replace its downloaded file and run again from `resize`.
 */
export class LocalWorkdir {
    public readonly root: string;

    public constructor(root: string) {
        this.root = path.resolve(root);
    }

    public cardDownloadFolder(setCode: string, locale: CardImageLocale): string {
        return path.join(this.root, 'downloaded', checkedSetCode(setCode), locale);
    }

    public cardDownloadPath(setCode: string, locale: CardImageLocale, cardNumber: number, face: CardImageFace): string {
        return path.join(this.cardDownloadFolder(setCode, locale), `${cardImageStem(cardNumber, face)}.png`);
    }

    public tokenDownloadFolder(setCode: string, locale: CardImageLocale): string {
        return path.join(this.root, 'downloaded', tokenFolderName(setCode), locale);
    }

    public tokenDownloadPath(setCode: string, locale: CardImageLocale, tokenId: string): string {
        return path.join(this.tokenDownloadFolder(setCode, locale), `${checkedTokenId(tokenId)}.png`);
    }

    /**
     * Where the record of a downloaded image's source is kept: beside it, as `{stem}.source.json`.
     * Stages list images by extension, so they never mistake a record for an image.
     */
    public sourceRecordPath(downloadPath: string): string {
        return path.join(path.dirname(downloadPath), `${path.parse(downloadPath).name}.source.json`);
    }

    public cardImageFolder(setCode: string, locale: CardImageLocale, format: CardImageFormat, size: CardImageSize): string {
        return path.join(this.root, 'processed', checkedSetCode(setCode), locale, format, size);
    }

    /** Where a processed card image is kept: the same shape as its S3 key, under `processed/`. */
    public cardImagePath(location: ICardImageLocation): string {
        return path.join(
            this.cardImageFolder(location.setCode, location.locale, location.format, location.size),
            `${cardImageStem(location.cardNumber, location.face)}.webp`
        );
    }

    public tokenImageFolder(setCode: string, locale: CardImageLocale, format: CardImageFormat): string {
        return path.join(this.root, 'processed', tokenFolderName(setCode), locale, format);
    }

    public tokenImagePath(setCode: string, locale: CardImageLocale, format: CardImageFormat, tokenId: string): string {
        return path.join(this.tokenImageFolder(setCode, locale, format), `${checkedTokenId(tokenId)}.webp`);
    }

    /**
     * Writes a file, creating its folder. The bytes go to a temporary file that is then renamed, so
     * an interrupted run never leaves a half-written image for the next stage to read.
     */
    public async writeFileAsync(filePath: string, bytes: Uint8Array): Promise<void> {
        await fs.mkdir(path.dirname(filePath), { recursive: true });
        const temporaryPath = `${filePath}.${randomUUID()}.partial`;
        await fs.writeFile(temporaryPath, bytes);
        await fs.rename(temporaryPath, filePath);
    }

    /** A file's bytes, or `null` if it doesn't exist. */
    public async readFileAsync(filePath: string): Promise<Buffer | null> {
        try {
            return await fs.readFile(filePath);
        } catch (error) {
            if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
                return null;
            }
            throw error;
        }
    }

    public async existsAsync(filePath: string): Promise<boolean> {
        try {
            await fs.access(filePath);
            return true;
        } catch {
            return false;
        }
    }

    /**
     * The names of the files in a folder with one of the given extensions (such as `.png`), sorted,
     * or none if the folder doesn't exist. Extensions are matched case-insensitively.
     */
    public async listFilesAsync(folder: string, extensions: readonly string[]): Promise<string[]> {
        let entries: Dirent[];
        try {
            entries = await fs.readdir(folder, { withFileTypes: true });
        } catch (error) {
            if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
                return [];
            }
            throw error;
        }

        const wanted = new Set(extensions.map((extension) => extension.toLowerCase()));
        return entries
            .filter((entry) => entry.isFile() && wanted.has(path.extname(entry.name).toLowerCase()))
            .map((entry) => entry.name)
            .sort();
    }
}

function checkedSetCode(setCode: string): string {
    if (!isCardImageSetCode(setCode)) {
        throw new Error(`Set code must be upper-case letters and digits, got '${setCode}'`);
    }
    return setCode;
}

function tokenFolderName(setCode: string): string {
    return `T${checkedSetCode(setCode)}`;
}

function checkedTokenId(tokenId: string): string {
    if (!(/^\d+$/).test(tokenId)) {
        throw new Error(`Token id must be numeric, got '${tokenId}'`);
    }
    return tokenId;
}
