import { EnumHelpers } from '../../game/core/utils/EnumHelpers';

/** The languages the cards are printed in, which a player can choose between with the Card Language preference. */
export enum CardLanguage {
    English = 'en',
    French = 'fr',
    German = 'de',
    Spanish = 'es',
    Italian = 'it',
}

/** Reads a language from a source we can't vouch for, such as a client or a saved preference. Anything unrecognized is English. */
export function parseCardLanguage(value: unknown): CardLanguage {
    return typeof value === 'string' && EnumHelpers.isEnumValue(value, CardLanguage)
        ? value as CardLanguage
        : CardLanguage.English;
}
