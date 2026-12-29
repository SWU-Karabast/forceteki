// Maps a card record from FFG's API to the record `fetch-cards` writes in card-data/official. Only the mapping lives
// here, no corrections: those are in card-data/patches, applied when the card data is generated.

import type { ArenaName, AspectName, CardTypeName, IOfficialCard, IPrinting, KeywordNameText, TraitName, TranslatedLanguage, TranslatedNames } from '../../card-data/defineCard';
import { cardTypeNames, translatedLanguages } from '../../card-data/defineCard';
import { renderAbilityText } from './abilityText';
import { isCardType } from './fieldRules';
import type { IApiCard, IApiRelation } from './officialApi';

function relationNames(relations: IApiRelation[] | null | undefined): string[] {
    return (relations ?? []).map((relation) => relation.name.toLowerCase());
}

/** The names in alphabetical order, as the lists of an official file are: FFG's order changes from one response to the next. */
function sortedNames<T extends string>(relations: IApiRelation[] | null | undefined): T[] {
    return relationNames(relations).sort() as T[];
}

function describe(card: IApiCard) {
    return `${card.id} (${card.title}${card.subtitle ? ' | ' + card.subtitle : ''})`;
}

/** Whether a record's cardUID is given: a card FFG is still entering, such as a preview leader, can lack one. */
export function isCardUIDGiven(cardUID: string | null): cardUID is string {
    return cardUID != null && cardUID !== '';
}

/** A card record's titles in the other languages, by language, then by the record's id (IApiCard.id). */
export type LocalizedTitles = Partial<Record<TranslatedLanguage, Record<string, string>>>;

/**
 * The record's titles in the languages where FFG's differs from its English title, the languages in alphabetical order.
 * FFG gives the English title where it has no translation, so a title the same as the English one is no translation.
 */
function translateTitle(card: IApiCard, localizedTitles: LocalizedTitles): TranslatedNames {
    const translated: TranslatedNames = {};
    for (const language of translatedLanguages) {
        const title = localizedTitles[language]?.[card.id];
        if (title != null && title !== '' && title !== card.title) {
            translated[language] = title;
        }
    }
    return translated;
}

/** Maps a card record from FFG's API, with the printings given (oldest set first) and its titles in the other languages. */
export function mapCard(card: IApiCard, printings: IPrinting[], localizedTitles: LocalizedTitles): IOfficialCard {
    const types = card.types.map((type) => type.slug);
    if (types.length !== 1 || !isCardType(types[0])) {
        throw new Error(`The card record ${describe(card)} has the types ${JSON.stringify(types)}: a record should have exactly one of ${cardTypeNames.join(', ')}`);
    }
    const type = types[0] as CardTypeName;
    const isLeader = type === 'leader';
    const isBase = type === 'base';
    const isEvent = type === 'event';

    const keywords = sortedNames<KeywordNameText>(card.keywords);

    // The leader's back face (the deployed unit) carries its text and deploy cost. Every other card's secondary
    // text box is either its Piloting ability or, rarely, an "Epic Action"-style ability.
    const auxiliaryText = renderAbilityText(card.auxiliaryText_html);
    const hasPilotText = !isLeader && keywords.includes('piloting');

    if (!isCardUIDGiven(card.cardUID)) {
        throw new Error(`The card record ${describe(card)} has no cardUID`);
    }

    // Every record has its text fields, empty or not: one without them means the API has renamed or dropped them, which
    // would otherwise leave every card's text blank.
    if (!('abilityText_html' in card) || !('auxiliaryText_html' in card) || (isLeader && !('abilityText_html' in (card.reverse ?? {})))) {
        throw new Error(`The card record ${describe(card)} has no abilityText_html or auxiliaryText_html field: has the API changed how it serves card text?`);
    }

    const cost = isBase ? null : (isLeader ? card.reverse?.cost : card.cost);
    const power = isEvent || isBase ? null : card.power;
    const hp = isEvent ? null : card.hp;
    const text = renderAbilityText(card.abilityText_html);
    const deployBox = isLeader ? renderAbilityText(card.reverse?.abilityText_html) : null;

    // Empty fields are left out, in this order
    const record: Partial<IOfficialCard> = {};
    record.id = card.cardUID.padStart(10, '0'); // the API stores the id as a number, dropping leading zeros
    record.title = card.title;
    if (card.subtitle) {
        record.subtitle = card.subtitle;
    }
    const translatedTitles = translateTitle(card, localizedTitles);
    if (Object.keys(translatedTitles).length > 0) {
        record.translatedTitles = translatedTitles;
    }
    record.type = type;
    if (card.unique === true) {
        record.unique = true;
    }
    if (cost != null) {
        record.cost = cost;
    }
    if (power != null) {
        record.power = power;
    }
    if (hp != null) {
        record.hp = hp;
    }
    const arena = relationNames(card.arenas)[0];
    if (arena != null) {
        record.arena = arena as ArenaName;
    }
    record.aspects = sortedNames<AspectName>(card.aspects);
    record.traits = sortedNames<TraitName>(card.traits);
    record.keywords = keywords;
    if (text != null) {
        record.text = text;
    }
    if (deployBox != null) {
        record.deployBox = deployBox;
    }
    if (!hasPilotText && auxiliaryText != null) {
        record.epicAction = auxiliaryText;
    }
    if (hasPilotText && auxiliaryText != null) {
        record.pilotText = auxiliaryText;
    }
    record.printings = printings;

    return record as IOfficialCard;
}
