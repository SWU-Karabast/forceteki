import { createHash } from 'node:crypto';
import { z } from 'zod';
import { CardImageSource } from '../../../utils/cardImages/CardImageLabels';
import type { IDownloadedImage } from '../sources/SourceImage';
import type { LocalWorkdir } from '../workdir/LocalWorkdir';

/**
 * The record of where a downloaded image came from, kept beside it as `{stem}.source.json`, so a later
 * run of the upload stages (`--from resize`, say) can label the images made from it.
 *
 * The record holds a hash of the image. If the image no longer matches, someone replaced it by hand,
 * which is how corrections are made, so its images are labelled as a manual correction. An image
 * without a record is labelled the same way: the tool can't say where it came from.
 */

/** Where a download came from. */
export interface ISourceRecord {
    source: CardImageSource;
    url: string;

    /** The source's ETag for the image, when it sent one. */
    etag?: string;

    /** The card's name, when the source gave one (swudb's API does; probing and FFG don't). */
    cardName?: string;

    /** SHA-256 of the downloaded bytes, in hex. */
    sha256: string;
}

/** A download as its images' labels describe it. */
export interface IDownloadDescription {
    source: CardImageSource;
    sourceEtag?: string;
    cardName?: string;
}

/** One image to save, with the record of where it came from. */
export interface IDownloadToSave {
    path: string;
    image: IDownloadedImage;
    source: CardImageSource;
    cardName?: string;
}

const sourceRecordSchema = z.object({
    source: z.enum(CardImageSource),
    url: z.string(),
    etag: z.string().optional(),
    cardName: z.string().optional(),
    sha256: z.string().regex(/^[0-9a-f]{64}$/),
});

/**
 * Saves downloaded images, each after its record, in the order given. A run stopped partway leaves at
 * worst a record without its image, which the next run's download replaces, never an image whose
 * record is missing. Put the file that marks the card as downloaded last.
 */
export async function saveDownloadsAsync(workdir: LocalWorkdir, downloads: readonly IDownloadToSave[]): Promise<void> {
    for (const download of downloads) {
        const record: ISourceRecord = {
            source: download.source,
            url: download.image.url,
            sha256: sha256Hex(download.image.bytes),
        };
        if (download.image.etag) {
            record.etag = download.image.etag;
        }
        if (download.cardName) {
            record.cardName = download.cardName;
        }

        await workdir.writeFileAsync(workdir.sourceRecordPath(download.path), Buffer.from(JSON.stringify(record, null, 2) + '\n'));
        await workdir.writeFileAsync(download.path, download.image.bytes);
    }
}

/** A download's record, or `null` if it has none or the record can't be read. */
export async function readSourceRecordAsync(workdir: LocalWorkdir, downloadPath: string): Promise<ISourceRecord | null> {
    const bytes = await workdir.readFileAsync(workdir.sourceRecordPath(downloadPath));
    if (!bytes) {
        return null;
    }

    let parsed: unknown;
    try {
        parsed = JSON.parse(bytes.toString('utf8'));
    } catch {
        return null;
    }

    const result = sourceRecordSchema.safeParse(parsed);
    return result.success ? result.data : null;
}

/**
 * What a download is, for its images' labels: its source as recorded, or a manual correction if the
 * image has no record or has changed since it was downloaded. A changed image keeps its recorded card
 * name, which a correction doesn't change.
 */
export async function describeDownloadAsync(workdir: LocalWorkdir, downloadPath: string): Promise<IDownloadDescription> {
    const [bytes, record] = await Promise.all([workdir.readFileAsync(downloadPath), readSourceRecordAsync(workdir, downloadPath)]);
    if (!record || !bytes) {
        return { source: CardImageSource.Manual };
    }

    if (record.sha256 !== sha256Hex(bytes)) {
        return withCardName({ source: CardImageSource.Manual }, record.cardName);
    }

    const description: IDownloadDescription = { source: record.source };
    if (record.etag) {
        description.sourceEtag = record.etag;
    }
    return withCardName(description, record.cardName);
}

function withCardName(description: IDownloadDescription, cardName: string | undefined): IDownloadDescription {
    if (cardName) {
        description.cardName = cardName;
    }
    return description;
}

function sha256Hex(bytes: Uint8Array): string {
    return createHash('sha256').update(bytes)
        .digest('hex');
}
