/**
 * The members of `Card` that card code reads and the card state views expose, and how each one maps onto
 * a view. Everything else on `Card` is left as it is: engine machinery and mutators silently, and the card's own
 * state the views do not have (identity counters among it) with a note (`analysis.ts`).
 */

/** The engine file that declares the views, from the repository's root. */
export const VIEWS_FILE = 'server/game/core/lki/CardPropertiesInterfaces.ts';

export enum ViewKind {

    /** `cardStates.getLastKnownProperties(card)`: the default for every read (D-37). */
    LastKnown = 'lastKnown',

    /** `cardStates.getCurrentProperties(card)`: presence (D-37). A selector's candidate is read directly (D-38). */
    Current = 'current'
}

/** The card state getter's call that gives each view. */
export const viewGetters: Readonly<Record<ViewKind, string>> = {
    [ViewKind.LastKnown]: 'getLastKnownProperties',
    [ViewKind.Current]: 'getCurrentProperties'
};

export interface ICardMember {

    /** The member's name on the views. Differs from the `Card` name only for the renamed accessors. */
    readonly viewName: string;

    /** Whether card code calls it. A renamed accessor is called on `Card` and read on the view. */
    readonly calledOnCard: boolean;
    readonly calledOnView: boolean;

    /** Only the current view has it: where the card is now, or whether it is in play, attached or in an attack. */
    readonly presence?: boolean;

    /**
     * Every game object has a member of its name, and so does every event (`event.name`): a read of it on an `any`
     * receiver outside the fixed set says nothing of a card, and the report does not list it. On one in the fixed set it
     * may be a player's (`context.target` where the target is a player), so the codemod leaves it as it is there too,
     * and the report lists it.
     */
    readonly everyObjectHasIt?: boolean;
}

const characteristic = (name: string): ICardMember => ({ viewName: name, calledOnCard: false, calledOnView: false });
const check = (name: string): ICardMember => ({ viewName: name, calledOnCard: true, calledOnView: true });
const renamed = (viewName: string): ICardMember => ({ viewName, calledOnCard: true, calledOnView: false });

/** Keyed by the member's name on `Card`. */
export const cardMembers: ReadonlyMap<string, ICardMember> = new Map<string, ICardMember>([
    // characteristics every card has; a card's `name` (deprecated on `Card`) is its title
    ['title', characteristic('title')],
    ['name', { ...characteristic('title'), everyObjectHasIt: true }],
    ['subtitle', characteristic('subtitle')],
    ['type', characteristic('type')],
    ['getType', renamed('type')],
    ['controller', characteristic('controller')],
    ['owner', characteristic('owner')],
    ['traits', characteristic('traits')],
    ['aspects', characteristic('aspects')],
    ['keywords', characteristic('keywords')],
    ['unique', characteristic('unique')],
    ['cost', characteristic('cost')],
    ['printedCost', characteristic('printedCost')],
    ['hasCost', check('hasCost')],
    ['hasSomeTrait', check('hasSomeTrait')],
    ['hasEveryTrait', check('hasEveryTrait')],
    ['hasSomeAspect', check('hasSomeAspect')],
    ['hasEveryAspect', check('hasEveryAspect')],
    ['hasSomeKeyword', check('hasSomeKeyword')],
    ['getNumericKeywordTotal', check('getNumericKeywordTotal')],

    // kind checks
    ...['isUnit', 'isUpgrade', 'isBase', 'canBeExhausted', 'canBeDamaged', 'canBeInPlay', 'isEvent', 'isLeader',
        'isLeaderUnit', 'isNonLeaderUnit', 'isToken', 'isTokenUnit', 'isTokenUpgrade', 'isShield', 'isExperience',
        'isAdvantage', 'isWeakness', 'isCreditToken', 'isForceToken'].map((name) => [name, check(name)] as [string, ICardMember]),

    // a card that can be exhausted or damaged, a base, a unit, an upgrade
    ['exhausted', characteristic('exhausted')],
    ['damage', characteristic('damage')],
    ['remainingHp', characteristic('remainingHp')],
    ['getHp', renamed('hp')],
    ['isUpgraded', check('isUpgraded')],
    ['getPrintedPower', renamed('printedPower')],
    ['getPrintedHp', renamed('printedHp')],
    ['defaultArena', characteristic('defaultArena')],
    ['getPower', renamed('power')],
    ['hasShield', check('hasShield')],
    ['hasExperience', check('hasExperience')],
    ['hasWeakness', check('hasWeakness')],
    ['printedUpgradePower', characteristic('printedUpgradePower')],
    ['printedUpgradeHp', characteristic('printedUpgradeHp')],

    // presence: the current view only
    ['zoneName', { ...characteristic('zoneName'), presence: true }],
    ['zone', { ...characteristic('zone'), presence: true }],
    ['isInPlay', { ...check('isInPlay'), presence: true }],
    ['isAttached', { ...check('isAttached'), presence: true }],
    ['isResource', { ...check('isResource'), presence: true }],
    ['isAttacking', { ...check('isAttacking'), presence: true }],
    ['isDefending', { ...check('isDefending'), presence: true }],
    ['activeAttack', { ...characteristic('activeAttack'), presence: true }],
]);

/**
 * Members whose values are cards. On the views they are references (`ICardReference`), which game systems do not
 * accept and which never equal a card. So the codemod reads one through the view only when its value is only read in
 * turn, through the getter; one that is used as a card stays on the live card (plan, step 3.2, F7).
 */
export const cardValuedMembers: ReadonlySet<string> = new Set(['upgrades', 'capturedUnits', 'parentCard', 'parentUnit']);

/** The card-valued members that are arrays of cards. */
export const cardArrayMembers: ReadonlySet<string> = new Set(['upgrades', 'capturedUnits']);

/**
 * The in-play ids, with which card code tells two copies of a card apart by hand (`cardPlay.inPlayId !==
 * context.source.inPlayId`), and `identityId`, the counter behind them read in any zone. The views have none, as
 * D-40's flip compares references instead, so a read of one stays on the live card.
 */
export const inPlayIdMembers: ReadonlySet<string> = new Set(['inPlayId', 'mostRecentInPlayId', 'identityId']);

/**
 * The fields of `Card` named as members of the views that are other values: a unit's printed power and HP before any
 * override of its printed attributes, where the views' `printedPower` and `printedHp` are `getPrintedPower()` and
 * `getPrintedHp()`, with the override. A read of one stays on the live card, as a member the views do not have.
 */
export const rawPrintedMembers: ReadonlySet<string> = new Set(['printedPower', 'printedHp']);

/** `Card`'s lists of a card's abilities, which the views answer as questions instead. */
export const abilityListMembers: ReadonlySet<string> = new Set(['canRegisterTriggeredAbilities', 'getTriggeredAbilities', 'getWhenDefeatedAbilities',
    'getActionAbilities', 'getConstantAbilities']);

/** What D-40 gives card code in place of a member of `Card` the views do not have, where it has decided (§7, "Card code changes"). */
export enum MissingMemberFinal {

    /** A member of the views of the same name (`printedType`, `internalName`), read through the getter like any other. */
    ViewMember = 'a member of the views',

    /** The card's reference itself, used as the key (`uuid`). */
    Reference = 'the reference itself',

    /** A question on the current view (the ability lists: `hasWhenDefeatedAbility()` and the like). */
    AbilityQuestion = 'a question on the current view',

    /** A question that takes a reference (`canAttach()`), whose home is still open: roughly the current view's. */
    ReferenceQuestion = 'a question that takes a reference'
}

/**
 * {@link MissingMemberFinal} by member. A member not here, such as `getBountyKeywords()`, `printedKeywords` or a raw
 * printed field ({@link rawPrintedMembers}), has no decided member or getter call yet.
 */
export const missingMemberFinals: ReadonlyMap<string, MissingMemberFinal> = new Map([
    ['internalName', MissingMemberFinal.ViewMember],
    ['printedType', MissingMemberFinal.ViewMember],
    ['uuid', MissingMemberFinal.Reference],
    ...[...abilityListMembers].map((member): [string, MissingMemberFinal] => [member, MissingMemberFinal.AbilityQuestion]),
    ['canAttach', MissingMemberFinal.ReferenceQuestion]
]);

/** The question on the current view an ability list becomes, where one answers what the list is asked. */
export const abilityQuestions: ReadonlyMap<string, string> = new Map([['getWhenDefeatedAbilities', 'hasWhenDefeatedAbility']]);

/**
 * Checks on `Card` that narrow its type (each is a type guard there), so a guard written with one can be what a later
 * live access relies on, and be kept on the live card for it.
 */
export const narrowingChecks: ReadonlySet<string> = new Set(['isUnit', 'isUpgrade', 'isBase', 'isEvent', 'isLeader', 'isLeaderUnit',
    'isNonLeaderUnit', 'isToken', 'isTokenUnit', 'isTokenUpgrade', 'isShield', 'isExperience', 'isAdvantage', 'isWeakness',
    'isCreditToken', 'isForceToken', 'canBeExhausted', 'canBeDamaged', 'canBeInPlay', 'hasCost', 'isInPlay', 'isAttached']);

/**
 * Members that only a card in play has, on both views. Reading one needs the view's in-play guard: a unit's stats, and
 * the card-valued members, which on the views are a unit's in play and an upgrade's in play (a base's `upgrades` and
 * `capturedUnits` need none, but a base is never in play as `isInPlay()` answers it, so a guard on one stays false).
 */
export const inPlayMembers: ReadonlySet<string> = new Set([
    'power', 'hp', 'damage', 'remainingHp', 'exhausted', 'isUpgraded', 'hasShield', 'hasExperience', 'hasWeakness',
    ...cardValuedMembers
]);

/**
 * The nine kinds of selector callback (D-38): each one's first parameter is a candidate, a card the engine asks the
 * ability about. `match` is a cost adjuster's, asked about the card being played, and an effect's that makes units
 * enter play ready, asked about the unit entering.
 */
export const selectorCallbacks: ReadonlySet<string> = new Set([
    'cardCondition', 'matchTarget', 'attackerCondition', 'multiSelectCardCondition', 'attachTargetCondition',
    'targetCondition', 'shouldCardHaveDamageModification', 'multiSelectCondition', 'match'
]);

/**
 * The array methods whose callback is handed the array's elements, and which of its parameters are elements: a
 * reduction's accumulator comes first, and a sort compares two.
 */
export const arrayCallbackElements: ReadonlyMap<string, readonly number[]> = new Map([
    ...['filter', 'some', 'every', 'find', 'findIndex', 'findLast', 'findLastIndex', 'map', 'forEach', 'flatMap']
        .map((method) => [method, [0]] as [string, number[]]),
    ['reduce', [1]],
    ['reduceRight', [1]],
    ['sort', [0, 1]]
]);
