import type { TokenName } from '../../game/core/Constants';
import { TokenCardName, TokenUnitName, TokenUpgradeName } from '../../game/core/Constants';
import { Contract } from '../../game/core/utils/Contract';
import type { ICardDataJson, ICardMap, ICardMapEntry, ICardMapJson, INameTranslationsJson } from './CardDataInterfaces';
import { NameType } from './CardDataInterfaces';
import type { CardLanguage } from './CardLanguage';

export type ITokenCardsData = Record<TokenName, ICardDataJson>;

export abstract class CardDataGetter {
    public readonly cardMap: ICardMap;

    private readonly knownCardInternalNames: Set<string>;
    private readonly _allNonLeaderCardTitles: string[];
    private readonly _playableCardTitles: string[];
    private readonly _setCodeMap: Map<string, string>;
    private readonly _tokenData: ITokenCardsData;
    private readonly _leaders: { name: string; id: string; subtitle?: string }[];
    private readonly nameTranslations: INameTranslationsJson;

    protected static readonly setCodeMapFileName = '_setCodeMap.json';
    protected static readonly cardMapFileName = '_cardMap.json';
    protected static readonly allNonLeaderCardTitlesFileName = '_allNonLeaderCardTitles.json';
    protected static readonly playableCardTitlesFileName = '_playableCardTitles.json';
    protected static readonly leaderNamesFileName = '_leaderNames.json';
    protected static readonly nameTranslationsFileName = '_nameTranslations.json';

    public get cardIds(): string[] {
        return Array.from(this.cardMap.keys());
    }

    public get allNonLeaderCardTitles(): string[] {
        return this._allNonLeaderCardTitles;
    }

    public get playableCardTitles(): string[] {
        return this._playableCardTitles;
    }

    public get setCodeMap(): Map<string, string> {
        return this._setCodeMap;
    }

    public get tokenData(): ITokenCardsData {
        return this._tokenData;
    }

    public getLeaderCards() {
        return this._leaders;
    }

    public constructor(
        cardMapJson: ICardMapJson,
        tokenData: ITokenCardsData,
        allNonLeaderCardTitles: string[],
        playableCardTitles: string[],
        setCodeMap: Record<string, string>,
        leaderNames: { name: string; id: string; subtitle?: string }[],
        nameTranslations: INameTranslationsJson,
    ) {
        this.cardMap = new Map<string, ICardMapEntry>();
        this.knownCardInternalNames = new Set<string>();

        for (const cardMapEntry of cardMapJson) {
            this.cardMap.set(cardMapEntry.id, cardMapEntry);
            this.knownCardInternalNames.add(cardMapEntry.internalName);
        }

        this._allNonLeaderCardTitles = allNonLeaderCardTitles;
        this._playableCardTitles = playableCardTitles;
        this._setCodeMap = new Map(Object.entries(setCodeMap));
        this._tokenData = tokenData;
        this._leaders = leaderNames;
        this.nameTranslations = nameTranslations;
    }

    /**
     * What a card title or trait is called in the given language. A name with no translation, such as a preview card's,
     * stays in English. No two card titles, and no two traits, have the same translation.
     */
    public translateName(name: string, type: NameType, language: CardLanguage): string {
        const key = type === NameType.Trait ? name.toLowerCase() : name;
        return this.nameTranslations[language]?.[type][key] ?? name;
    }

    protected abstract getCardInternalAsync(relativePath: string): Promise<ICardDataJson>;
    protected abstract getRelativePathFromInternalName(internalName: string);

    public getCardAsync(id: string): Promise<ICardDataJson> {
        const relativePath = this.getRelativePathFromInternalName(this.getInternalName(id));
        return this.getCardInternalAsync(relativePath);
    }

    public getCardByNameAsync(internalName: string): Promise<ICardDataJson> {
        this.checkInternalName(internalName);
        return this.getCardInternalAsync(this.getRelativePathFromInternalName(internalName));
    }

    public getCardBySetCodeAsync(setCode: string): Promise<ICardDataJson> {
        const relativePath = this.getRelativePathFromInternalName(this.getInternalNameFromSetCode(setCode));
        return this.getCardInternalAsync(relativePath);
    }

    protected static async getTokenCardsDataAsync(getCardAsync: (id: string) => Promise<ICardDataJson>): Promise<ITokenCardsData> {
        return {
            [TokenUnitName.BattleDroid]: await getCardAsync('battle-droid'),
            [TokenUnitName.CloneTrooper]: await getCardAsync('clone-trooper'),
            [TokenUnitName.TIEFighter]: await getCardAsync('tie-fighter'),
            [TokenUnitName.XWing]: await getCardAsync('xwing'),
            [TokenUnitName.Spy]: await getCardAsync('spy'),
            [TokenUnitName.Mandalorian]: await getCardAsync('mandalorian'),
            [TokenUnitName.Beast]: await getCardAsync('beast'),
            [TokenUpgradeName.Experience]: await getCardAsync('experience'),
            [TokenUpgradeName.Shield]: await getCardAsync('shield'),
            [TokenUpgradeName.Advantage]: await getCardAsync('advantage'),
            [TokenUpgradeName.Weakness]: await getCardAsync('weakness'),
            [TokenCardName.Force]: await getCardAsync('the-force'),
            [TokenCardName.Credit]: await getCardAsync('credit'),
        };
    }

    protected static getTokenCardsDataSync(getCard: (id: string) => ICardDataJson): ITokenCardsData {
        return {
            [TokenUnitName.BattleDroid]: getCard('battle-droid'),
            [TokenUnitName.CloneTrooper]: getCard('clone-trooper'),
            [TokenUnitName.TIEFighter]: getCard('tie-fighter'),
            [TokenUnitName.XWing]: getCard('xwing'),
            [TokenUnitName.Spy]: getCard('spy'),
            [TokenUnitName.Mandalorian]: getCard('mandalorian'),
            [TokenUnitName.Beast]: getCard('beast'),
            [TokenUpgradeName.Experience]: getCard('experience'),
            [TokenUpgradeName.Shield]: getCard('shield'),
            [TokenUpgradeName.Advantage]: getCard('advantage'),
            [TokenUpgradeName.Weakness]: getCard('weakness'),
            [TokenCardName.Force]: getCard('the-force'),
            [TokenCardName.Credit]: getCard('credit'),
        };
    }

    protected checkInternalName(internalName: string) {
        Contract.assertTrue(this.knownCardInternalNames.has(internalName), `Card ${internalName} not found in card map`);
    }

    protected getInternalName(id: string) {
        const internalName = this.cardMap.get(id)?.internalName;
        Contract.assertNotNullLike(internalName, `Card ${id} not found in card map`);
        return internalName;
    }

    protected getInternalNameFromSetCode(setCode: string) {
        const id = this.setCodeMap.get(setCode);
        Contract.assertNotNullLike(setCode, `Card ${setCode} not found in card map`);

        return this.getInternalName(id);
    }
}
