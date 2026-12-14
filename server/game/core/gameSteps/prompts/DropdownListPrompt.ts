import type { INameList } from '../../../../utils/cardData/CardDataInterfaces';
import { CardLanguage } from '../../../../utils/cardData/CardLanguage';
import type { Card } from '../../card/Card';
import type { Game } from '../../Game';
import type { Player } from '../../Player';
import type { IPlayerPromptStateProperties } from '../../PlayerPromptState';
import { Contract } from '../../utils/Contract';
import type { IPromptPropertiesBase } from '../PromptInterfaces';
import { UiPrompt } from './UiPrompt';

export interface IDropdownListPromptProperties extends IPromptPropertiesBase {
    options: INameList;
    source: Card;

    /** Called with the English name of the player's choice, whatever language they saw it in */
    choiceHandler: (choice: string) => void;
}

/**
 * Prompt for presenting the player with a dropdown list of names, in the language the player reads their cards in.
 * Response data must be returned via {@link Game.menuButton}.
 *
 * Result will be passed to `properties.choiceHandler`.
 */
export class DropdownListPrompt extends UiPrompt {
    private readonly _activePrompt: IPlayerPromptStateProperties;

    /** The options as the player sees them, in order, each with its English name */
    private readonly englishNameByOption: Map<string, string>;

    public constructor(
        game: Game,
        private readonly player: Player,
        private readonly properties: IDropdownListPromptProperties
    ) {
        Contract.assertTrue(properties.options?.names.length > 1, `DropdownListPrompt requires at least two options, instead received ${properties.options?.names.length}`);

        super(game);

        if (!properties.waitingPromptTitle) {
            properties.waitingPromptTitle = 'Waiting for opponent to choose an option for ' + properties.source.name;
        }

        const menuTitle = 'Choose an option from the list';
        const activePromptTitle = typeof properties.activePromptTitle === 'string' ? properties.activePromptTitle : null;

        this.englishNameByOption = this.buildOptions();

        this._activePrompt = {
            menuTitle,
            promptTitle: this.properties.promptTitle || activePromptTitle || (this.properties.source ? this.properties.source.name : undefined),
            dropdownListOptions: [...this.englishNameByOption.keys()],
            promptUuid: this.uuid
        };
    }

    private buildOptions(): Map<string, string> {
        const { type, names } = this.properties.options;
        const language = this.player.cardLanguage;

        // the English lists are already in order
        if (language === CardLanguage.English) {
            return new Map(names.map((name) => [name, name]));
        }

        const { compare } = new Intl.Collator(language);
        return new Map(
            names
                .map((name): [string, string] => [this.game.cardDataGetter.translateName(name, type, language), name])
                .sort(([a], [b]) => compare(a, b))
        );
    }

    public override activeCondition(player) {
        return player === this.player;
    }

    public override activePromptInternal(): IPlayerPromptStateProperties {
        return this._activePrompt;
    }

    public override waitingPrompt(): IPlayerPromptStateProperties {
        return { menuTitle: this.properties.waitingPromptTitle, promptUuid: this.uuid };
    }

    /** Selected list option is returned via this call */
    public override menuCommand(player: Player, arg: string, uuid: string): boolean {
        this.checkPlayerAndUuid(player, uuid);
        Contract.assertMapHasKey(this.englishNameByOption, arg);

        this.properties.choiceHandler(this.englishNameByOption.get(arg));
        this.complete();

        return true;
    }
}
