/**
 * Every feature flag the server knows. Who each one is on for is stored in DynamoDB and set from the
 * admin panel; adding a flag here and to {@link featureFlagDefinitions} is what makes it exist. To retire
 * a flag, remove it from both and remove the code that reads it. Its stored item is then ignored.
 */
export enum FeatureFlag {}

/**
 * The type of a flag's name in production code, so that only a member of {@link FeatureFlag} compiles. Use this
 * rather than the enum itself, because TypeScript does not treat an enum with no members as a string enum: while
 * no flag is defined this is `never`, and otherwise it is the enum.
 */
export type FeatureFlagName = Extract<FeatureFlag, string>;

export interface IFeatureFlagDefinition {

    /** What turning the flag on does, shown in the admin panel. */
    description: string;

    /**
     * Whether the flag is enabled (on for everyone) before any admin has set it. A flag that gates
     * something new starts off, so deploying it changes nothing until someone assigns it or enables it.
     */
    defaultEnabled: boolean;

    /** Whether the client is told the flag's value for the caller. Leave false for flags only the server reads. */
    exposeToClient: boolean;
}

/** The flags a server knows, by name. Production's are {@link featureFlagDefinitions}; specs pass their own. */
export type FeatureFlagDefinitions<TFlag extends string = FeatureFlagName> = Readonly<Record<TFlag, IFeatureFlagDefinition>>;

export const featureFlagDefinitions: FeatureFlagDefinitions = {};

/** Whether `flag` names one of `definitions`. */
export function isDefinedFeatureFlag<TFlag extends string>(flag: string, definitions: FeatureFlagDefinitions<TFlag>): flag is TFlag {
    return Object.prototype.hasOwnProperty.call(definitions, flag);
}

/** The name of every flag in `definitions`. */
export function getDefinedFeatureFlags<TFlag extends string>(definitions: FeatureFlagDefinitions<TFlag>): TFlag[] {
    return Object.keys(definitions) as TFlag[];
}

/** The name of every flag in `definitions` that the client is told about. */
export function getClientFeatureFlagNames<TFlag extends string>(definitions: FeatureFlagDefinitions<TFlag>): TFlag[] {
    return getDefinedFeatureFlags(definitions).filter((flag) => definitions[flag].exposeToClient);
}
