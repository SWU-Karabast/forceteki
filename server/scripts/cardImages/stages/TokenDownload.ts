import { CardImageLocale } from '../../../utils/cardImages/CardImageKeys';
import { CardImageSource } from '../../../utils/cardImages/CardImageLabels';
import { CardImagesError } from '../CardImagesErrors';
import type { ITokenMapping } from '../CommandLine';
import { FfgRequestError } from '../sources/FfgClient';
import { SourceRequestError } from '../sources/SourceHttp';
import type { IDownloadedImage } from '../sources/SourceImage';
import { SourceImageError } from '../sources/SourceImage';
import { mapWithConcurrencyAsync } from '../util/Concurrency';
import { readSourceRecordAsync, saveDownloadsAsync } from './SourceRecord';
import type { IStageContext } from './StageRunner';

/**
 * Token mode's download: each token in `--tokens` is downloaded under its numeric id, so the later
 * stages' files are already named for upload.
 *
 * - **English** comes from swudb, by the swudb id (see `SwudbClient.getTokenImageAsync` for where it
 *   looks). Tokens are expected to be on swudb, so a token found nowhere stops the run, as in the
 *   Python script, unless `--ffg-en-fallback` finds it among FFG's English images.
 * - **Other locales** come from FFG by numeric id. A token FFG lacks gets an English copy in the
 *   fallback stage.
 */
export async function downloadTokensAsync(context: IStageContext, tokens: readonly ITokenMapping[]): Promise<void> {
    const { commandLine, setCode, log } = context;
    log.heading(`Download tokens (set=T${setCode}, count=${tokens.length}, locales=${commandLine.locales.join(',')})`);

    if (commandLine.locales.includes(CardImageLocale.English)) {
        await downloadEnglishTokensAsync(context, tokens);
    }

    for (const locale of commandLine.locales.filter((candidate) => candidate !== CardImageLocale.English)) {
        await downloadLocalizedTokensAsync(context, tokens, locale);
    }
}

async function downloadEnglishTokensAsync(context: IStageContext, tokens: readonly ITokenMapping[]): Promise<void> {
    const { commandLine, setCode, dependencies, log } = context;
    const { workdir, swudb, ffg } = dependencies;
    const missing: string[] = [];
    let downloaded = 0;
    let alreadyHere = 0;

    await mapWithConcurrencyAsync(tokens, Math.min(commandLine.workers, tokens.length), async (token) => {
        const path = workdir.tokenDownloadPath(setCode, CardImageLocale.English, token.tokenId);
        const exists = await workdir.existsAsync(path);
        if (exists && !commandLine.overwriteDownloads && (await readSourceRecordAsync(workdir, path))?.source !== CardImageSource.FfgEnglish) {
            alreadyHere++;
            return;
        }

        let triedUrls: string[] = [];
        try {
            const result = await swudb.getTokenImageAsync(setCode, token.swudbId);
            triedUrls = result.triedUrls;
            if (result.image) {
                await saveTokenAsync(context, CardImageLocale.English, token, result.image, CardImageSource.Swudb);
                downloaded++;
                return;
            }
        } catch (error) {
            if (!isRequestFailure(error)) {
                throw error;
            }
            triedUrls.push(`(${error.message})`);
        }

        // An earlier FFG substitute is kept until swudb has the token.
        if (exists && !commandLine.overwriteDownloads) {
            alreadyHere++;
            return;
        }

        if (commandLine.ffgEnglishFallback) {
            try {
                const image = await findFfgTokenImageAsync(context, token, CardImageLocale.English);
                if (image) {
                    await saveTokenAsync(context, CardImageLocale.English, token, image, CardImageSource.FfgEnglish);
                    log.info(`FFG English fallback: token ${token.swudbId} (id ${token.tokenId})`);
                    downloaded++;
                    return;
                }
                triedUrls.push(`FFG's English images (id ${token.tokenId}): none`);
            } catch (error) {
                if (!isRequestFailure(error)) {
                    throw error;
                }
                triedUrls.push(`FFG's English images (id ${token.tokenId}): ${error.message}`);
            }
        }

        missing.push(`Token ${token.swudbId} (id ${token.tokenId}) isn't on swudb. Tried:\n      ${triedUrls.join('\n      ')}`);
    });

    log.info(`en: ${downloaded} downloaded, ${alreadyHere} already here`);
    if (missing.length > 0) {
        throw new CardImagesError(
            `${missing.join('\n')}\nCheck that each swudb id is right and that the token is on swudb.com. ` +
            'If swudb keeps it at a path not tried above, add that path to SwudbClient.getTokenImageAsync.'
        );
    }
}

async function downloadLocalizedTokensAsync(context: IStageContext, tokens: readonly ITokenMapping[], locale: CardImageLocale): Promise<void> {
    const { commandLine, setCode, dependencies, log } = context;
    const { workdir } = dependencies;
    let downloaded = 0;
    let alreadyHere = 0;
    let notOnFfg = 0;
    const failed: string[] = [];

    await mapWithConcurrencyAsync(tokens, Math.min(commandLine.workers, tokens.length), async (token) => {
        if (!commandLine.overwriteDownloads && await workdir.existsAsync(workdir.tokenDownloadPath(setCode, locale, token.tokenId))) {
            alreadyHere++;
            return;
        }

        try {
            const image = await findFfgTokenImageAsync(context, token, locale);
            if (image) {
                await saveTokenAsync(context, locale, token, image, CardImageSource.Ffg);
                downloaded++;
            } else {
                notOnFfg++;
            }
        } catch (error) {
            if (!isRequestFailure(error)) {
                throw error;
            }
            failed.push(`token ${token.tokenId}: ${error.message}`);
        }
    });

    log.info(`${locale}: ${downloaded} downloaded, ${alreadyHere} already here, ${notOnFfg} not on FFG yet${failed.length > 0 ? `, ${failed.length} failed` : ''}`);
    for (const failure of failed) {
        log.warn(`${locale} ${failure}`);
    }
}

/** A token's image from FFG in a locale, or `null` if FFG has none. */
async function findFfgTokenImageAsync(context: IStageContext, token: ITokenMapping, locale: CardImageLocale): Promise<IDownloadedImage | null> {
    const { ffg } = context.dependencies;
    const url = await ffg.getTokenArtUrlAsync(token.tokenId, locale);
    if (!url) {
        return null;
    }

    const result = await ffg.getImageAsync(url);
    return result.image ?? null;
}

function saveTokenAsync(context: IStageContext, locale: CardImageLocale, token: ITokenMapping, image: IDownloadedImage, source: CardImageSource): Promise<void> {
    const { workdir } = context.dependencies;
    context.log.detail(`+ ${token.swudbId} -> ${locale}/${token.tokenId}.png (${source})`);
    return saveDownloadsAsync(workdir, [{ path: workdir.tokenDownloadPath(context.setCode, locale, token.tokenId), image, source }]);
}

function isRequestFailure(error: unknown): error is Error {
    return error instanceof SourceRequestError || error instanceof SourceImageError || error instanceof FfgRequestError;
}
