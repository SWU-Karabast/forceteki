import { CardImageLocale } from '../../../utils/cardImages/CardImageKeys';
import { CardImagesExitCode, CardImagesStage } from '../CardImagesOptions';
import type { ICardImageStage, IStageContext } from './StageRunner';
import { describeTarget } from './StageRunner';

/**
 * The fallback stage: in each locale other than English, every card face (or token) with no download
 * of its own gets copies of its English images, so every locale's images are complete even while
 * FFG lags behind swudb.
 *
 * Which images are English copies isn't recorded: an image is one exactly when its locale has no
 * download for it. So a copy is also refreshed when the English image changes, which the Python
 * script never did, and an image FFG has since published replaces its copy in the resize stage.
 *
 * With `--strict-locales`, any locale served with English copies stops the run with exit code 3,
 * after the list of what each locale lacks.
 */
export class FallbackStage implements ICardImageStage {
    public readonly stage = CardImagesStage.Fallback;

    public async runAsync(context: IStageContext): Promise<CardImagesExitCode> {
        const { commandLine, layout, dependencies, log } = context;
        const { workdir } = dependencies;
        const otherLocales = commandLine.locales.filter((locale) => locale !== CardImageLocale.English);
        if (otherLocales.length === 0) {
            log.heading('Fallback (skipped: only en in --locales)');
            return CardImagesExitCode.Success;
        }

        log.heading(`Fallback (${describeTarget(context)}, locales=${otherLocales.join(',')})`);
        const englishItems = await layout.listProcessedItemsAsync(CardImageLocale.English);
        const copiesByLocale = new Map<CardImageLocale, string[]>();
        let filesWritten = 0;

        for (const locale of otherLocales) {
            const downloads = await layout.listDownloadsAsync(locale);
            const copies: string[] = [];
            for (const item of englishItems.filter((candidate) => !downloads.byStem.has(candidate.stem))) {
                let hasEnglishImage = false;
                for (const englishFile of layout.processedFiles(CardImageLocale.English, item)) {
                    const englishImage = await workdir.readFileAsync(englishFile.path);
                    if (!englishImage) {
                        continue;
                    }

                    hasEnglishImage = true;
                    const localeFile = layout.counterpartIn(locale, englishFile, item);
                    const current = await workdir.readFileAsync(localeFile.path);
                    if (!current?.equals(englishImage)) {
                        await workdir.writeFileAsync(localeFile.path, englishImage);
                        filesWritten++;
                        log.detail(`+ fallback ${current ? 'refresh' : 'copy'} en -> ${locale}/${localeFile.format}/${localeFile.size}/${item.stem}`);
                    }
                }

                if (hasEnglishImage) {
                    copies.push(item.stem);
                }
            }
            copiesByLocale.set(locale, copies);
        }

        log.info(`${filesWritten} ${layout.kind} image file(s) copied or refreshed from en`);
        this.printSummary(context, copiesByLocale);

        const lacking = Array.from(copiesByLocale).filter(([, copies]) => copies.length > 0);
        if (commandLine.strictLocales && lacking.length > 0) {
            const total = lacking.reduce((sum, [, copies]) => sum + copies.length, 0);
            log.error(`--strict-locales: stopping before upload. ${lacking.length} locale(s) lack ${total} ${layout.kind} image(s) and would be served English ones:`);
            for (const [locale, copies] of lacking) {
                log.line(`${locale}: ${copies.length}`);
            }
            return CardImagesExitCode.StrictLocales;
        }

        return CardImagesExitCode.Success;
    }

    /** Which images each locale is served in English, listed by name, so it's clear what FFG still lacks. */
    private printSummary(context: IStageContext, copiesByLocale: ReadonlyMap<CardImageLocale, string[]>): void {
        const { layout, log } = context;
        log.info(`Fallback summary: ${layout.kind}s served with the English image`);
        if (Array.from(copiesByLocale.values()).every((copies) => copies.length === 0)) {
            log.line('(none: every locale has its own images)');
            return;
        }

        for (const locale of Array.from(copiesByLocale.keys()).sort()) {
            const copies = copiesByLocale.get(locale);
            log.line(`${locale}: ${copies.length} ${layout.kind}${copies.length === 1 ? '' : 's'}`);
            for (const stem of copies) {
                log.line(`  - ${stem}`);
            }
        }
    }
}
