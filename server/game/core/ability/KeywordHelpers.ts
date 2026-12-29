import type { CostKeywordName, IKeywordProperties, KeywordNameOrProperties, NumericKeywordName } from '../../Interfaces';
import type { Card } from '../card/Card';
import type { PlayType } from '../Constants';
import { Aspect, KeywordName } from '../Constants';
import { Contract } from '../utils/Contract';
import { Helpers } from '../utils/Helpers';
import { EnumHelpers } from '../utils/EnumHelpers';
import { BountyKeywordInstance, KeywordInstance, KeywordWithAbilityDefinition, KeywordWithCostValues, KeywordWithNumericValue } from './KeywordInstance';
import type { PlayCardAction } from './PlayCardAction';
import type { IReplaceKeywordProperties } from '../ongoingEffect/effectImpl/ReplaceKeyword';
import type { IParsedKeyword } from './KeywordTextParser';
import { isNumericType, parseKeywordsFromText } from './KeywordTextParser';

export { isNumericType };

export function parseKeywords(
    card: Card,
    expectedKeywordsRaw: string[],
    cardText: string,
    pilotText: string
): KeywordInstance[] {
    const expectedKeywords = EnumHelpers.checkConvertToEnum(expectedKeywordsRaw, KeywordName);

    return parseKeywordsFromText(expectedKeywords, cardText, pilotText, card.internalName)
        .map((keyword) => buildKeywordInstance(keyword, card));
}

function buildKeywordInstance(keyword: IParsedKeyword, card: Card): KeywordInstance {
    if (keyword.value != null) {
        return new KeywordWithNumericValue(keyword.name as NumericKeywordName, card, keyword.value);
    }

    if (keyword.cost != null) {
        const aspects = keyword.cost.aspects.length > 0 ? EnumHelpers.checkConvertToEnum(keyword.cost.aspects, Aspect) : [];
        return new KeywordWithCostValues(keyword.name as CostKeywordName, card, keyword.cost.amount, aspects, keyword.cost.additionalCosts);
    }

    switch (keyword.name) {
        case KeywordName.Bounty:
            return new BountyKeywordInstance(keyword.name, card);
        case KeywordName.Coordinate:
            return new KeywordWithAbilityDefinition(keyword.name, card);
        default: // default case is a keyword with no params
            return new KeywordInstance(keyword.name, card);
    }
}

/**
 * Applies any keyword replacement effects (e.g. "replace any Raid it has or gains with Restore")
 * to the passed keyword instances. Each instance is replaced at most once, so two replacement
 * effects can't chain into each other.
 *
 * @param card The card whose keyword list is being replaced; used as the owning card for any new instances created here.
 */
export function applyKeywordReplacements(instances: KeywordInstance[], replacements: IReplaceKeywordProperties[], card: Card): KeywordInstance[] {
    if (replacements.length === 0) {
        return instances;
    }

    return instances.map((instance) => {
        const replacement = replacements.find((replacementProps) => replacementProps.from === instance.name);
        if (replacement == null) {
            return instance;
        }

        return buildReplacementKeywordInstance(instance, replacement.to, card);
    });
}

function buildReplacementKeywordInstance(instance: KeywordInstance, replacementName: KeywordName, card: Card): KeywordInstance {
    Contract.assertFalse(
        instance.hasCostValue() || instance.hasAbilityDefinition(),
        `Cannot replace keyword ${instance.name} on ${card.internalName} as it has cost values or an ability definition`
    );

    if (instance.hasNumericValue()) {
        Contract.assertTrue(
            isNumericType[replacementName],
            `Cannot replace numeric keyword ${instance.name} on ${card.internalName} with non-numeric keyword ${replacementName}`
        );

        return new KeywordWithNumericValue(replacementName as NumericKeywordName, card, instance.value);
    }

    Contract.assertFalse(
        isNumericType[replacementName],
        `Cannot replace non-numeric keyword ${instance.name} on ${card.internalName} with numeric keyword ${replacementName}`
    );

    return new KeywordInstance(replacementName, card);
}

/**
 * Deduplicates keyword instances per CR 7.5.4 stacking rules:
 * - Non-stacking keywords (Ambush, Grit, Hidden, Overwhelm, Plot, Saboteur, Sentinel, Shielded, Support):
 *   collapse to a single instance per name.
 * - Numeric-stacking keywords (Bolster, Raid, Restore, Exploit): collapse to a single instance per name with summed value.
 * - Cost-bearing keywords (Smuggle, Piloting) and ability-definition keywords (Bounty, Coordinate):
 *   each instance is its own independent ability, so all are kept.
 *
 * @param card The card whose keyword list is being deduped; used as the owning card for any new instances created here.
 */
export function dedupeKeywords(instances: KeywordInstance[], card: Card): KeywordInstance[] {
    const result: KeywordInstance[] = [];
    const seenNonStacking = new Set<KeywordName>();
    const numericTotals = new Map<NumericKeywordName, number>();

    for (const instance of instances) {
        if (instance.hasNumericValue()) {
            const existing = numericTotals.get(instance.name);
            numericTotals.set(instance.name, (existing ?? 0) + instance.value);
            continue;
        }

        if (instance.hasCostValue() || instance.hasAbilityDefinition()) {
            result.push(instance);
            continue;
        }

        if (seenNonStacking.has(instance.name)) {
            continue;
        }
        seenNonStacking.add(instance.name);
        result.push(instance);
    }

    for (const [name, sum] of numericTotals) {
        result.push(new KeywordWithNumericValue(name, card, sum));
    }

    return result;
}

export function keywordFromProperties(properties: IKeywordProperties, card: Card) {
    switch (properties.keyword) {
        case KeywordName.Bolster:
        case KeywordName.Restore:
        case KeywordName.Raid:
        case KeywordName.Exploit:
            return new KeywordWithNumericValue(properties.keyword, card, properties.amount);

        case KeywordName.Bounty:
            return new BountyKeywordInstance(properties.keyword, card, properties.ability);

        case KeywordName.Smuggle:
        case KeywordName.Piloting:
            return new KeywordWithCostValues(properties.keyword, card, properties.cost, properties.aspects, false);

        case KeywordName.Coordinate:
            return new KeywordWithAbilityDefinition(properties.keyword, card, properties.ability);

        case KeywordName.Ambush:
        case KeywordName.Fortify:
        case KeywordName.Grit:
        case KeywordName.Hidden:
        case KeywordName.Overwhelm:
        case KeywordName.Plot:
        case KeywordName.Saboteur:
        case KeywordName.Sentinel:
        case KeywordName.Shielded:
        case KeywordName.Support:
            return new KeywordInstance(properties.keyword, card);

        default:
            // eslint-disable-next-line forceteki/no-raw-token-text
            throw new Error(`Keyword '${(properties as any).keyword}' is not implemented yet`);
    }
}

export const hasWhileInPlayAbility: Record<KeywordName, boolean> = {
    [KeywordName.Ambush]: false,
    [KeywordName.Bolster]: false,
    [KeywordName.Bounty]: false,
    [KeywordName.Coordinate]: true,
    [KeywordName.Exploit]: false,
    [KeywordName.Fortify]: false,
    [KeywordName.Grit]: false,
    [KeywordName.Hidden]: true,
    [KeywordName.Overwhelm]: false,
    [KeywordName.Piloting]: false,
    [KeywordName.Plot]: false,
    [KeywordName.Raid]: false,
    [KeywordName.Restore]: false,
    [KeywordName.Saboteur]: false,
    [KeywordName.Sentinel]: false,
    [KeywordName.Shielded]: false,
    [KeywordName.Smuggle]: false,
    [KeywordName.Support]: false
};

export function getCheapestPlayAction<TAbility extends PlayCardAction>(playType: PlayType, actions: TAbility[]): PlayCardAction | null {
    const nonMatchingActions = actions.filter((action) => action.playType !== playType);
    Contract.assertTrue(nonMatchingActions.length === 0, `Found at least one action that is not a ${playType} play action`);

    if (actions.length === 0) {
        return null;
    }
    if (actions.length === 1) {
        return actions[0];
    }

    let cheapestAction = null;
    let cheapestAmount = Infinity;
    for (const action of actions) {
        Contract.assertTrue(action.isPlayCardAbility());
        const cost = action.getAdjustedCost(action.createContext());
        if (cost < cheapestAmount) {
            cheapestAmount = cost;
            cheapestAction = action;
        }
    }

    return cheapestAction;
}

export function keywordDescription(keyword: KeywordNameOrProperties): string {
    if (typeof keyword === 'string') {
        return Helpers.capitalize(keyword);
    }

    if ('amount' in keyword) {
        return `${Helpers.capitalize(keyword.keyword)} ${keyword.amount}`;
    }

    return Helpers.capitalize(keyword.keyword);
}