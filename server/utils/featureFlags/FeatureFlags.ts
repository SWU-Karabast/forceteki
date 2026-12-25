/**
 * Every feature flag the server knows. Who each one is on for is stored in DynamoDB and set from the
 * admin panel; adding a flag here and to {@link featureFlagDefinitions} is what makes it exist. To retire
 * a flag, remove it from both and remove the code that reads it. Its stored item is then ignored.
 */
export enum FeatureFlag {}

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
export type FeatureFlagDefinitions = Readonly<Record<string, IFeatureFlagDefinition>>;

export const featureFlagDefinitions: Readonly<Record<FeatureFlag, IFeatureFlagDefinition>> = {};

/** Whether `flag` names one of `definitions`. */
export function isDefinedFeatureFlag(flag: string, definitions: FeatureFlagDefinitions): boolean {
    return Object.prototype.hasOwnProperty.call(definitions, flag);
}
