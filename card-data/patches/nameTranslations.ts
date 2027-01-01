// Translated names the official data is missing or has wrong (see scripts/cardData/nameTranslations.ts).
// `npm run fetch-cards` reports each entry the official data no longer needs.

import type { TraitNameTranslations, TranslatedLanguage } from '../defineCard';

/**
 * Titles of the tokens, as printed. The official listing does not include tokens (see tokens.ts), so each token needs
 * an entry here, or it is shown in English.
 */
export const tokenTitleTranslations: Record<string, Record<TranslatedLanguage, string>> = {
    'Advantage': { fr: 'Avantage', de: 'Vorteil', es: 'Ventaja', it: 'Vantaggio' },
    'Battle Droid': { fr: 'Droïde de Combat', de: 'Kampfdroide', es: 'Droide de combate', it: 'Droide da Battaglia' },
    'Beast': { fr: 'Bête', de: 'Bestie', es: 'Bestia', it: 'Bestia' },
    'Clone Trooper': { fr: 'Soldat Clone', de: 'Klontruppler', es: 'Soldado clon', it: 'Clone Soldato' },
    'Credit': { fr: 'Crédit', de: 'Kredit', es: 'Crédito', it: 'Credito' },
    'Experience': { fr: 'Expérience', de: 'Erfahrung', es: 'Experiencia', it: 'Esperienza' },
    'Mandalorian': { fr: 'Mandalorien', de: 'Mandalorianer', es: 'Mandaloriano', it: 'Mandaloriano Corazzato' },
    'Shield': { fr: 'Bouclier', de: 'Schild', es: 'Escudo', it: 'Scudo' },
    'Spy': { fr: 'Espion', de: 'Spion', es: 'Espía', it: 'Spia' },
    'The Force': { fr: 'La Force', de: 'Die Macht', es: 'La Fuerza', it: 'Forza' },
    'TIE Fighter': { fr: 'Chasseur TIE', de: 'TIE-Jäger', es: 'Caza TIE', it: 'Caccia TIE' },
    'Weakness': { fr: 'Faiblesse', de: 'Schwäche', es: 'Debilidad', it: 'Debolezza' },
    'X-Wing': { fr: 'X-Wing', de: 'X-Flügler', es: 'Ala-X', it: 'Ala-X' },
};

/** Trait names the official data (card-data/official/traitNames.ts) misspells, by trait as in the card data (lowercase). */
export const traitTranslationCorrections: TraitNameTranslations = {
    'starlight beacon': { fr: 'Station du Flambeau Stellaire' }, // the official name runs the last two words together
};
