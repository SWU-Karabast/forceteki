import { Aspect } from '../Constants';
import { Helpers } from '../utils/Helpers';

const aspects: ReadonlySet<string> = new Set<string>(Object.values(Aspect));

/** A run of aspect tokens (`:cunning::villainy:`), the way `TextHelper.aspectList` writes them with no separator. */
const aspectRun = /:([a-z]+):(?::[a-z]+:)*/g;
const aspectToken = /:([a-z]+):/g;

/**
 * Text a writer puts in a file, with the tokens the platform's client turns into icons (`TextHelper`) written as the
 * words they stand for: the words the same text has in a test build. A file is read by programs that know nothing of
 * those tokens, and a block's `text` is words for a human (SPEC §13.1).
 *
 * `{resource:2}` is "2 resources", `{keyword:restore:2}` "Restore 2", `{keyword:keywords}` "Keywords",
 * `{trait:bounty-hunter}` "Bounty Hunter", `:villainy:` "Villainy", and a run of aspects after a resource amount (a
 * printed cost) "2 resources (Cunning, Villainy)".
 */
export function plainText(text: string): string {
    if (!text.includes('{') && !text.includes(':')) {
        return text;
    }
    const words = text
        .replace(/\{resource:(\d+)\}/g, (_, amount: string) => `${amount} resource${amount === '1' ? '' : 's'}`)
        .replace(/\{keyword:([a-z]+)(?::(\d+))?\}/g, (_, name: string, amount: string | undefined) =>
            (amount === undefined ? Helpers.capitalize(name) : `${Helpers.capitalize(name)} ${amount}`))
        .replace(/\{trait:([a-z0-9-]+)\}/g, (_, trait: string) => Helpers.titleCase(trait.replace(/-/g, ' ')));
    return words.replace(aspectRun, (run: string, first: string, offset: number) => {
        const names = [...run.matchAll(aspectToken)].map((match) => match[1]);
        if (!aspects.has(first) || names.some((name) => !aspects.has(name))) {
            return run;
        }
        const list = names.map((name) => Helpers.capitalize(name)).join(', ');
        // straight after a resource amount: a printed cost
        return (/\d+ resources?$/).test(words.slice(0, offset)) ? ` (${list})` : list;
    });
}
