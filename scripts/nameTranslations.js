const { TRAIT_TRANSLATIONS, UNTRANSLATED_TRAITS } = require('./traitTranslations');

/** The languages the game is printed in besides English, by the locale codes FFG's data and our preferences both use. */
const TRANSLATED_LANGUAGES = ['fr', 'de', 'es', 'it'];

/** Makes every quote in a title the same kind (e.g., 'Benthic "Two Tubes"' instead of 'Benthic “Two Tubes”') */
function straightenQuotes(title) {
    return title
        .replace(/“|”|„/g, '"')
        .replace(/«\s*|\s*»/g, '"')
        .replace(/‘|’/g, '\'');
}

/** Turns a translated title from FFG's data, which can carry layout markup, into plain text that can be typed and searched for. */
function cleanTranslatedTitle(title) {
    return straightenQuotes(title.replace(/<[^>]*>/g, ' '))
        .replace(/\s+/g, ' ')
        .replace(/(?<=\S)[‐‑–—](?=\S)/g, '-')       // some hyphens inside names are typeset as dashes ('C–3PO')
        .trim();
}

/** The titles of one card from FFG's data in each language it has been translated to, keyed by locale. */
function getTranslatedTitles(cardAttributes) {
    const translatedTitles = {};
    for (const { attributes } of cardAttributes.localizations?.data ?? []) {
        const title = cleanTranslatedTitle(attributes.title ?? '');
        if (TRANSLATED_LANGUAGES.includes(attributes.locale) && title) {
            translatedTitles[attributes.locale] = title;
        }
    }
    return translatedTitles;
}

/**
 * A title translated differently on different printings takes the newest one.
 * @param printings the cards sharing a title, each `{ setId, translatedTitles }`
 * @param setOrder Map from set code to its place in release order
 */
function findNewestTranslation(printings, language, setOrder) {
    const newestFirst = printings
        .filter((printing) => printing.translatedTitles[language])
        .sort((a, b) =>
            (setOrder.get(b.setId.set) ?? 0) - (setOrder.get(a.setId.set) ?? 0) ||
            (b.setId.number ?? 0) - (a.setId.number ?? 0)
        );

    return newestFirst[0]?.translatedTitles[language];
}

/**
 * A player picks a name by how it is shown, so two names may not look the same. Any that would are left in English,
 * and since that can clash with another name's translation in turn, this repeats until every name is different.
 */
function keepDistinct(translations, englishNames, onClash) {
    const distinct = { ...translations };

    for (;;) {
        const namesByShown = new Map();
        for (const name of englishNames) {
            const shown = distinct[name] ?? name;
            namesByShown.set(shown, [...(namesByShown.get(shown) ?? []), name]);
        }

        const clashes = [...namesByShown].filter(([, names]) => names.length > 1);
        if (clashes.length === 0) {
            return distinct;
        }

        for (const [shown, names] of clashes) {
            onClash(shown, names);
            names.forEach((name) => delete distinct[name]);
        }
    }
}

/** Removes the names that are the same in English, which the server falls back to anyway. */
function omitSameAsEnglish(translations) {
    return Object.fromEntries(Object.entries(translations).filter(([name, translated]) => translated !== name));
}

function describeSome(names) {
    const maxNames = 10;
    return names.slice(0, maxNames).join(', ') + (names.length > maxNames ? `, and ${names.length - maxNames} more` : '');
}

/**
 * Builds what `_nameTranslations.json` holds: for each language, the translation of every card title and trait that
 * differs from English. A name that is missing is shown in English, which is how preview cards work until FFG has
 * published them.
 *
 * @param officialCards FFG's cards, each `{ title, setId, traits, translatedTitles }`
 * @param cardTitles every card title the server can offer in a list, in English
 * @param setOrder Map from set code to its place in release order
 * @param warn called with a message for each thing a developer should look at
 */
function buildNameTranslations({ officialCards, cardTitles, setOrder, warn }) {
    const printingsByTitle = new Map();
    for (const card of officialCards) {
        printingsByTitle.set(card.title, [...(printingsByTitle.get(card.title) ?? []), card]);
    }

    const traitNames = [...Object.keys(TRAIT_TRANSLATIONS), ...UNTRANSLATED_TRAITS];
    warnAboutUnknownTraits(officialCards, traitNames, warn);

    const nameTranslations = {};
    for (const language of TRANSLATED_LANGUAGES) {
        const warnAboutClash = (shown, names) =>
            warn(`"${shown}" would be the ${language} name of both ${names.join(' and ')}, so these are left in English`);

        const translatedTitles = {};
        const untranslatedTitles = [];
        for (const title of cardTitles) {
            const printings = printingsByTitle.get(title);
            const translated = printings && findNewestTranslation(printings, language, setOrder);

            if (translated) {
                translatedTitles[title] = translated;
            } else if (printings) {
                untranslatedTitles.push(title);
            }
        }

        if (untranslatedTitles.length > 0) {
            warn(`left in English because FFG's data has no ${language} title for them: ${describeSome(untranslatedTitles)}`);
        }

        const translatedTraits = Object.fromEntries(
            Object.entries(TRAIT_TRANSLATIONS).map(([trait, translations]) => [trait, translations[language]])
        );

        nameTranslations[language] = {
            cardTitles: omitSameAsEnglish(keepDistinct(translatedTitles, cardTitles, warnAboutClash)),
            traits: omitSameAsEnglish(keepDistinct(translatedTraits, traitNames, warnAboutClash)),
        };
    }

    return nameTranslations;
}

function warnAboutUnknownTraits(officialCards, traitNames, warn) {
    const knownTraits = new Set(traitNames.map((trait) => trait.toLowerCase()));
    const unknownTraits = new Set(officialCards.flatMap((card) => card.traits).filter((trait) => !knownTraits.has(trait)));

    for (const trait of unknownTraits) {
        const example = officialCards.find((card) => card.traits.includes(trait));
        warn(`the trait "${trait}" (on ${example.title}) is not in traitTranslations.js, so it is left in English. Add what the printed cards call it in each language`);
    }
}

module.exports = { buildNameTranslations, getTranslatedTitles, straightenQuotes };
