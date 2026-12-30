import type { ICardDataJson, ICardMapEntry, ISetCode } from '../../server/utils/cardData/CardDataInterfaces';

/** Lets each optional field also be null. */
type NullableOptional<T> = { [K in keyof T]: undefined extends T[K] ? T[K] | null : T[K] };

/**
 * A card's file in test/json/Card, as written. It is the engine's ICardDataJson, except that an absent value is often
 * null (the engine compiles without strict null checks, so ICardDataJson leaves null out), and a token has no card
 * number and no set codes.
 */
export type CardDataFile = Omit<NullableOptional<ICardDataJson>, 'setId' | 'setCodes'> & {
    setId: Pick<ISetCode, 'set'> & Partial<Pick<ISetCode, 'number'>>;
    setCodes?: ISetCode[];
};

/** An entry of _cardMap.json, as written: like a card's file, an absent value is often null. */
export type CardMapFileEntry = NullableOptional<ICardMapEntry>;
