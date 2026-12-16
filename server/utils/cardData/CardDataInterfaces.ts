import type { CardLanguage } from './CardLanguage';

export interface ICardMapEntry {
    id: string;
    title: string;
    subtitle?: string;
    internalName: string;
    cost?: number;
}

export type ICardMapJson = ICardMapEntry[];
export type ICardMap = Map<string, ICardMapEntry>;

/** The kinds of name that `_nameTranslations.json` translates, by the key it keeps each under. */
export enum NameType {
    CardTitle = 'cardTitles',
    Trait = 'traits',
}

/** A list of names for a player to choose from ("name a card", "name a trait"), in English. */
export interface INameList {

    /** The same word can be translated differently as a card and as a trait, so a list says which its names are. */
    type: NameType;
    names: string[];
}

/** For each language, the translation of every name that differs from English. Traits are lowercase, as in the card data. */
export type INameTranslationsJson = Partial<Record<CardLanguage, Record<NameType, Record<string, string>>>>;

export interface ISetCode {
    set: string;
    number: number;
}

export interface ICardDataJson {
    title: string;
    backSideTitle?: string;
    subtitle?: string;
    backSideSubtitle?: string;
    cost?: number;
    hp?: number;
    upgradeHp?: number;
    power?: number;
    upgradePower?: number;
    text?: string;
    pilotText?: string;
    deployBox?: string;
    epicAction?: string;
    unique: boolean;
    rules?: string;
    id: string;
    aspects: string[];
    backSideAspects?: string[];
    traits: string[];
    backSideTraits?: string[];
    arena?: string;
    keywords?: string[];
    types: string[];

    /** The default set code for this card. For cards with multiple set codes, this is the most recent set code. */
    setId: ISetCode;

    /** All valid set codes for this card, excluding Promo sets. */
    setCodes: ISetCode[];

    internalName: string;
}
