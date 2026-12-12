import { CardImagesExitCode, CardImagesStage } from '../CardImagesOptions';
import type { TruncatedImagesResult } from '../processing/ImageVariants';
import { makeStandardImagesAsync, makeTruncatedImagesAsync, TruncateSkipReason } from '../processing/ImageVariants';
import { ImageDecodeError } from '../processing/RgbImage';
import { mapWithConcurrencyAsync } from '../util/Concurrency';
import type { ICardImageStage, IStageContext } from './StageRunner';
import { describeTarget } from './StageRunner';

/**
 * The resize stage: each download becomes its standard images (for a card, 400 and 200 px; for a
 * token, 400 px), written over any made before, as the Python script does. An image that can't be
 * read is reported and skipped.
 */
export class ResizeStage implements ICardImageStage {
    public readonly stage = CardImagesStage.Resize;

    public async runAsync(context: IStageContext): Promise<CardImagesExitCode> {
        const { commandLine, layout, dependencies, log } = context;
        log.heading(`Resize (${describeTarget(context)}, locales=${commandLine.locales.join(',')})`);
        const dimensions = layout.standardDimensions(commandLine.imageSettings);

        for (const locale of commandLine.locales) {
            const downloads = await layout.listDownloadsAsync(locale);
            for (const fileName of downloads.unrecognised) {
                log.warn(`Skipping ${locale}/${fileName}: it isn't named like a ${layout.kind} image`);
            }
            if (downloads.byStem.size === 0) {
                log.info(`${locale}: nothing downloaded`);
                continue;
            }

            const unreadable: string[] = [];
            await mapWithConcurrencyAsync(Array.from(downloads.byStem.values()), commandLine.workers, async ({ item, path }) => {
                const source = await dependencies.workdir.readFileAsync(path);
                let images: Buffer[];
                try {
                    images = await makeStandardImagesAsync(source, dimensions, commandLine.imageSettings);
                } catch (error) {
                    if (!(error instanceof ImageDecodeError)) {
                        throw error;
                    }
                    unreadable.push(`${locale}/${item.stem}: ${error.message}`);
                    return;
                }

                const files = layout.standardFiles(locale, item);
                for (const [index, image] of images.entries()) {
                    await dependencies.workdir.writeFileAsync(files[index].path, image);
                }
                log.detail(`+ resize ${locale}/${item.stem}`);
            });

            log.info(`${locale}: ${downloads.byStem.size - unreadable.length} resized${unreadable.length > 0 ? `, ${unreadable.length} couldn't be read` : ''}`);
            unreadable.forEach((problem) => log.warn(problem));
        }

        return CardImagesExitCode.Success;
    }
}

/**
 * The truncate stage: each standard large image becomes its truncated images (for a card, 180 and
 * 100 px; for a token, 180 px). Landscape images and images too short to crop have none.
 */
export class TruncateStage implements ICardImageStage {
    public readonly stage = CardImagesStage.Truncate;

    public async runAsync(context: IStageContext): Promise<CardImagesExitCode> {
        const { commandLine, layout, dependencies, log } = context;
        log.heading(`Truncate (${describeTarget(context)}, locales=${commandLine.locales.join(',')})`);
        const dimensions = layout.truncatedDimensions(commandLine.imageSettings);

        for (const locale of commandLine.locales) {
            const items = await layout.listStandardItemsAsync(locale);
            if (items.length === 0) {
                log.info(`${locale}: no standard images to truncate`);
                continue;
            }

            const skipped = new Map<TruncateSkipReason, number>();
            const unreadable: string[] = [];
            await mapWithConcurrencyAsync(items, commandLine.workers, async (item) => {
                const standardLarge = await dependencies.workdir.readFileAsync(layout.standardFiles(locale, item)[0].path);
                let result: TruncatedImagesResult;
                try {
                    result = await makeTruncatedImagesAsync(standardLarge, dimensions, commandLine.imageSettings);
                } catch (error) {
                    if (!(error instanceof ImageDecodeError)) {
                        throw error;
                    }
                    unreadable.push(`${locale}/${item.stem}: ${error.message}`);
                    return;
                }

                if (result.images) {
                    const files = layout.truncatedFiles(locale, item);
                    for (const [index, image] of result.images.entries()) {
                        await dependencies.workdir.writeFileAsync(files[index].path, image);
                    }
                    log.detail(`+ truncate ${locale}/${item.stem}`);
                    return;
                }

                skipped.set(result.skipped, (skipped.get(result.skipped) ?? 0) + 1);
                log.detail(`- truncate ${locale}/${item.stem}: ${result.skipped}`);
            });

            const landscape = skipped.get(TruncateSkipReason.Landscape) ?? 0;
            const tooShort = skipped.get(TruncateSkipReason.TooShort) ?? 0;
            const truncated = items.length - landscape - tooShort - unreadable.length;
            log.info(
                `${locale}: ${truncated} truncated, ${landscape} landscape skipped` +
                (tooShort > 0 ? `, ${tooShort} too short skipped` : '') +
                (unreadable.length > 0 ? `, ${unreadable.length} couldn't be read` : '')
            );
            unreadable.forEach((problem) => log.warn(problem));
        }

        return CardImagesExitCode.Success;
    }
}
