// The shapes of the files in card-data/. `npm run generate-cards` turns them into the engine's card data (test/json):
//   - official/: FFG's card data, one file per FFG card record, plus the sets (sets.ts) and the traits' names in the
//     other languages (traitNames.ts), written only by `npm run fetch-cards` (see scripts/cardData/fetchCards.ts). Each
//     carries a checksum, and generation fails for a file edited by hand.
//   - mocks/: cards FFG has not published yet, written by hand, one file per card. mocks/reprints.ts adds an upcoming
//     printing to a card FFG has already published.
//   - patches/: corrections to FFG's data, written by hand.
//
// The names in these files (aspects, traits, keywords, sets) are typed with the engine's enums, and each card type
// allows only the fields it can have, so a misspelled or misplaced value shows up in the editor and in
// `npx tsc -p card-data`. Generation checks the same things when it loads the files (scripts/cardData/fieldRules.ts).
//
// The define* functions only give each file its type: they return what they are given.

import type { Aspect, KeywordName, Trait } from '../server/game/core/Constants';
import { CardLanguage } from '../server/utils/cardData/CardLanguage';
import type { SwuSetId } from '../server/utils/deck/SwuSetData';

/** The card types as FFG names them. A card record has exactly one. */
export const cardTypeNames = ['leader', 'base', 'unit', 'event', 'upgrade'] as const;

export type CardTypeName = typeof cardTypeNames[number];

export type ArenaName = 'ground' | 'space';

export type AspectName = `${Aspect}`;

export type TraitName = `${Trait}`;

/** A keyword's name, without any value ('raid', not 'raid 2'). */
export type KeywordNameText = `${KeywordName}`;

/** A keyword as a mock gives it: with its value as printed, if it has one ('raid 2'). */
export type MockKeyword = KeywordNameText | `${KeywordNameText} ${number}`;

/** A set code as FFG writes it: a set the server knows (SwuSetId), in upper case. */
export type SetCode = Uppercase<`${SwuSetId}`>;

/** One printing of a card: its set code and its number in that set. */
export interface IPrinting {
    set: SetCode;
    number: number;
}

/** A language the cards are printed in other than English, as FFG's API names it ('fr'). */
export type TranslatedLanguage = Exclude<`${CardLanguage}`, `${CardLanguage.English}`>;

/** The languages the cards are printed in other than English, in alphabetical order, as a file lists them. */
export const translatedLanguages: TranslatedLanguage[] = Object.values(CardLanguage)
    .filter((language) => language !== CardLanguage.English)
    .map((language) => language as `${CardLanguage}` as TranslatedLanguage)
    .sort();

/** A name in each other language FFG gives it in, where that differs from the English name. */
export type TranslatedNames = Partial<Record<TranslatedLanguage, string>>;

/** What official/traitNames.ts holds: each trait's name in the other languages, where it differs from English. */
export type TraitNameTranslations = Partial<Record<TraitName, TranslatedNames>>;

// ############################# Official records #############################

/** The fields every official record has, whatever its type. */
interface IOfficialCardCommon {

    /** FFG's card id (`cardUID`), padded to 10 digits. */
    id: string;

    /** As FFG spells it: patches/nameCorrections.ts corrects a misspelled one. */
    title: string;
    subtitle?: string;

    /**
     * The title in each other language, where FFG gives one that differs from `title`: the "name a card" lists show it
     * to a player who has chosen that language (scripts/cardData/nameTranslations.ts). Left out if there is none.
     */
    translatedTitles?: TranslatedNames;
    unique?: true;

    /** In alphabetical order, as every list in an official file is, so a reordering by FFG changes no file. */
    aspects: AspectName[];
    traits: TraitName[];

    /** Without values ('raid', not 'raid 2'): the engine reads the values from the text. */
    keywords: KeywordNameText[];

    /** The text box, one ability per line. */
    text?: string;

    /** The secondary text box of a card without Piloting (a leader's Epic Action, mostly). */
    epicAction?: string;

    /** Every printing of this record in a set the server knows (SwuSetId), oldest set first. */
    printings: IPrinting[];
}

/**
 * The fields only some types of record have. FFG's data can lack any of them: generation fails for a card without one
 * its type needs, until a patch adds it.
 */
interface IOfficialTypeFields {

    /** A leader's is its deploy cost. */
    cost: number;

    /** A leader's are its deployed side's; an upgrade's are what it gives. */
    power: number;
    hp: number;
    arena: ArenaName;

    /** A leader's deployed side's text. */
    deployBox: string;

    /** The Piloting text box of a unit with Piloting. */
    pilotText: string;
}

/** The fields of IOfficialTypeFields each type of record can have. */
export const officialTypeFields = {
    leader: ['cost', 'power', 'hp', 'arena', 'deployBox'],
    base: ['hp'],
    unit: ['cost', 'power', 'hp', 'arena', 'pilotText'],
    event: ['cost'],
    upgrade: ['cost', 'power', 'hp'],
} as const satisfies Record<CardTypeName, readonly (keyof IOfficialTypeFields)[]>;

type OfficialCardOf<T extends CardTypeName> = IOfficialCardCommon & { type: T } &
  Partial<Pick<IOfficialTypeFields, typeof officialTypeFields[T][number]>>;

/** What a file in official/ holds: one FFG card record, as `fetch-cards` maps it, with the fields its type can have. */
export type OfficialCardDefinition = { [T in CardTypeName]: OfficialCardOf<T> }[CardTypeName];

/**
 * An official record with every field any type can have, for code that handles records of every type. A field FFG
 * leaves empty is left out. Values are FFG's: corrections go in card-data/patches, and generation applies them.
 */
export interface IOfficialCard extends IOfficialCardCommon, Partial<IOfficialTypeFields> {
    type: CardTypeName;
}

// ############################# Mocks #############################

/** The fields every mock has, whatever its type. */
interface IMockCardCommon {
    title: string;
    subtitle?: string;
    unique: boolean;
    aspects?: AspectName[];
    traits?: TraitName[];
    keywords?: MockKeyword[];

    /**
     * The text box. Without it, the text is the keywords, capitalized, one per line, then "mock ability text" if
     * hasNonKeywordAbility is set (a leader's goes in its deployBox).
     */
    text?: string;
    epicAction?: string;

    /** Whether the card has an ability other than its keywords: see `text`. */
    hasNonKeywordAbility?: boolean;

    printing: IPrinting;
}

/** The fields only some types of mock have. */
interface IMockTypeFields {

    /** A leader's is its deploy cost. */
    cost: number;

    /** A leader's are its deployed side's. */
    power: number;
    hp: number;
    arena: ArenaName;

    /** A leader's deployed side's text. */
    deployBox: string;

    /** What the card gives as an upgrade: an upgrade, or a unit with Piloting, needs them. */
    upgradePower: number;
    upgradeHp: number;

    /** A double-sided leader whose back is a different character. */
    backSideTitle: string;
    backSideSubtitle: string;
    backSideAspects: AspectName[];
    backSideTraits: TraitName[];
}

/** The fields of IMockTypeFields each type of mock must have, and may have. */
export const mockTypeFields = {
    leader: { required: ['cost', 'power', 'hp', 'arena'], optional: ['deployBox', 'backSideTitle', 'backSideSubtitle', 'backSideAspects', 'backSideTraits'] },
    base: { required: ['hp'], optional: [] },
    unit: { required: ['cost', 'power', 'hp', 'arena'], optional: ['upgradePower', 'upgradeHp'] },
    event: { required: ['cost'], optional: [] },
    upgrade: { required: ['cost', 'upgradePower', 'upgradeHp'], optional: ['power', 'hp'] },
} as const satisfies Record<CardTypeName, { required: readonly (keyof IMockTypeFields)[]; optional: readonly (keyof IMockTypeFields)[] }>;

type MockCardOf<T extends CardTypeName> = IMockCardCommon & { type: T } &
  Pick<IMockTypeFields, typeof mockTypeFields[T]['required'][number]> &
  Partial<Pick<IMockTypeFields, typeof mockTypeFields[T]['optional'][number]>>;

/**
 * What a file in mocks/ holds: a card FFG has not published yet, defined by hand from its preview, with the fields its
 * type needs. Its internal name comes from its title and subtitle, and its id from its internal name.
 */
export type MockCardDefinition = { [T in CardTypeName]: MockCardOf<T> }[CardTypeName];

/** A mock with every field any type can have, for code that handles mocks of every type. */
export interface IMockCard extends IMockCardCommon, Partial<IMockTypeFields> {
    type: CardTypeName;
}

/** An upcoming printing of a card FFG has already published, added to the official card's printings. */
export interface IMockReprint {
    internalName: string;
    printing: IPrinting;
}

export function defineCard(card: OfficialCardDefinition): IOfficialCard {
    return card;
}

/** The sets the official card records have printings in, in release order. */
export function defineSets(sets: SetCode[]): SetCode[] {
    return sets;
}

export function defineTraitNames(names: TraitNameTranslations): TraitNameTranslations {
    return names;
}

export function defineMock(card: MockCardDefinition): IMockCard {
    return card;
}

export function defineMockReprints(reprints: IMockReprint[]): IMockReprint[] {
    return reprints;
}
