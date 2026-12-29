// The single source of truth for corrections to the official card data (card-data/official). Generating the card data
// applies everything exported here, and `npm run fetch-cards` reports each patch the official data no longer needs
// (it already has the patched value) so it can be deleted.
//
// Every file in card-data/ is part of the card data hash, so the next build after a patch changes regenerates the
// card data.
//
// Patches are keyed by internal name (`title#subtitle`, lowercased and hyphenated: see `buildInternalName`), which
// identifies a card across all of its printings.

import type { CardDataFile } from '../../scripts/cardData/cardDataFile';
import { cardCorrections } from './cardCorrections';
import { duplicateAspects } from './duplicateAspects';
import { specialLeaders } from './specialLeaders';

export { nameCorrections } from './nameCorrections';
export { tokenTitleTranslations, traitTranslationCorrections } from './nameTranslations';
export { tokens } from './tokens';
export { uniqueSymbol } from './uniqueSymbol';
export { upgradeStats } from './upgradeStats';

/** The text fields in which the unique symbol can appear (see uniqueSymbol.ts). */
export type UniqueSymbolField = 'text' | 'deployBox' | 'epicAction' | 'pilotText';

/** The card fields a patch may replace. */
export type PatchableCardFields = Partial<Pick<CardDataFile,
  | 'aspects'
  | 'traits'
  | 'keywords'
  | 'unique'
  | 'cost'
  | 'power'
  | 'hp'
  | 'text'
  | 'deployBox'
  | 'pilotText'
  | 'backSideTitle'
  | 'backSideSubtitle'
  | 'backSideAspects'
  | 'backSideTraits'
>>;

export interface ICardPatch {

    /** Why the official data is wrong. */
    reason: string;

    /** The fields to replace, each with its correct value. */
    fields: PatchableCardFields;
}

export type CardPatches = Record<string, ICardPatch>;

/** Every field patch, by the file it came from (named in the report). A card may be patched by several files, but each field only by one. */
export const fieldPatchSources: Record<string, CardPatches> = {
    cardCorrections,
    duplicateAspects,
    specialLeaders,
};
