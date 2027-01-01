import type { PhaseName } from './game/core/Constants';
import type { CardLanguage } from './utils/cardData/CardLanguage';
import type { ICosmeticEntity } from './utils/cosmetics/CosmeticsInterfaces';

const defaultWindows = {
    setup: true,
    action: true,
    regroup: true
};

/** Built for each user, since a player's settings can be changed during a game. */
function buildDefaultSettings(): IUser['settings'] {
    return {
        optionSettings: {
            autoSingleTarget: true
        },
    };
}

export interface IUser {
    username: string;
    id: string;
    blockList: string[];
    promptedActionWindows: Record<PhaseName, boolean>;
    settings: Partial<{
        optionSettings: Partial<{
            autoSingleTarget: boolean;
        }>;

        /** The language lists of card and trait names are shown in. English if not given. */
        cardLanguage: CardLanguage;
    }>;
    cosmetics?: Partial<{
        cardback: ICosmeticEntity;
        background: ICosmeticEntity;
    }>;
}

export function getUserWithDefaultsSet(user?: Partial<IUser> & Pick<IUser, 'username' | 'id'>): IUser | undefined {
    if (!user) {
        return undefined;
    }

    return {
        blockList: [],
        settings: buildDefaultSettings(),
        promptedActionWindows: defaultWindows,
        ...user
    };
}
