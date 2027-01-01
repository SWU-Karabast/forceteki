import type { IModerationAction, IUserDataEntity, IUserPreferences } from '../../services/DynamoDBInterfaces';
import { CardLanguage, parseCardLanguage } from '../cardData/CardLanguage';

/**
 * Abstract base User class
 */
export abstract class User {
    /**
     * Checks if the user is authenticated (has an account)
     */
    public abstract isAuthenticatedUser(): boolean;

    /**
     * Checks if the user isn't authenticated (is anonymous)
     */
    public abstract isAnonymousUser(): boolean;

    /**
     * Gets the user's ID (either authenticated user ID or anonymous ID)
     */
    public abstract getId(): string;

    /**
     * Gets the user's username
     */
    public abstract getUsername(): string;

    /**
     * Gets a users welcomeMessage status
     */
    public abstract getShowWelcomeMessage(): boolean;

    /**
     * Gets a users welcomeMessage status
     */
    public abstract getUndoPopupSeenDate(): Date | null;

    /**
     * Gets the date the user last saw the timer tutorial popup
     */
    public abstract getTimerPopupSeenDate(): Date | null;

    /**
     * Gets the user's preferences
     */
    public abstract getPreferences(): IUserPreferences;

    /**
     * Sets the user's preferences
     */
    public abstract setPreferences(preferences: IUserPreferences): void;

    /**
     * Gets the language the user has chosen to see cards in
     */
    public abstract getCardLanguage(): CardLanguage;

    /**
     * Gets the object representation of the user for sending to the client
     */
    public abstract toJSON(): Record<string, any>;

    public abstract needsUsernameChange(): boolean;

    /**
     * Id of the UsernameChangesBlocked mod action whose one-time notice this user has acknowledged.
     */
    public abstract usernameChangesBlockedSeenActionId(): string | null;

    /**
     * Id of the ReportingDisabled mod action whose one-time notice this user has acknowledged.
     */
    public abstract reportingDisabledSeenActionId(): string | null;

    /**
     * Gets the user's moderation status
     */
    public abstract getModeration(): IModerationAction | null;

    /**
     * Whether this user has a client-provided ID (as opposed to a server-generated UUID).
     * Used for DAU tracking to avoid counting manufactured anonymous IDs.
     */
    public hasClientProvidedId(): boolean {
        return true;
    }
}

/**
 * Represents an authenticated user with a full account
 */
export class AuthenticatedUser extends User {
    public userData: IUserDataEntity;

    public constructor(userData: IUserDataEntity) {
        super();
        this.userData = userData;
    }

    public isAuthenticatedUser(): boolean {
        return true;
    }

    public isAnonymousUser(): boolean {
        return false;
    }

    public getId(): string {
        return this.userData.id;
    }

    public getShowWelcomeMessage(): boolean {
        return this.userData.showWelcomeMessage;
    }

    public getUndoPopupSeenDate(): Date | null {
        return this.userData.undoPopupSeenDate ? new Date(this.userData.undoPopupSeenDate) : null;
    }

    public getTimerPopupSeenDate(): Date | null {
        return this.userData.timerPopupSeenDate ? new Date(this.userData.timerPopupSeenDate) : null;
    }

    public getUsername(): string {
        return this.userData.username;
    }

    public getPreferences(): IUserPreferences {
        return this.userData.preferences;
    }

    public setPreferences(preferences: IUserPreferences) {
        this.userData.preferences = preferences;
    }

    public getCardLanguage(): CardLanguage {
        return parseCardLanguage(this.userData.preferences?.gameOptions?.cardLanguage);
    }

    public needsUsernameChange(): boolean {
        // undefined = false
        return !!this.userData.needsUsernameChange;
    }

    public usernameChangesBlockedSeenActionId(): string | null {
        return this.userData.usernameChangesBlockedSeenActionId ?? null;
    }

    public reportingDisabledSeenActionId(): string | null {
        return this.userData.reportingDisabledSeenActionId ?? null;
    }

    public getModeration(): IModerationAction | null {
        return this.userData.moderation ?? null;
    }

    public toJSON(): Record<string, any> {
        return {
            id: this.getId(),
            username: this.getUsername(),
            isAuthenticated: this.isAuthenticatedUser(),
            isAnonymousUser: this.isAnonymousUser(),
            preferences: this.getPreferences(),
        };
    }
}

/**
 * Represents an anonymous user without an account
 */
export class AnonymousUser extends User {
    /**
     * The display name for an anonymous user, derived from their id. Must stay in step with the
     * format the client shows (`anonymous ` plus the first 6 characters of the id).
     */
    public static usernameForId(id: string): string {
        return `anonymous ${id.substring(0, 6)}`;
    }

    public id: string;
    public username: string;
    private readonly _hasClientProvidedId: boolean;
    private readonly cardLanguage: CardLanguage;

    public constructor(
        id: string,
        username: string = 'Anonymous',
        hasClientProvidedId: boolean = false,
        cardLanguage: CardLanguage = CardLanguage.English
    ) {
        super();
        this.id = id;
        this.username = username;
        this._hasClientProvidedId = hasClientProvidedId;
        this.cardLanguage = cardLanguage;
    }

    public override hasClientProvidedId(): boolean {
        return this._hasClientProvidedId;
    }

    public isAuthenticatedUser(): boolean {
        return false;
    }

    public isAnonymousUser(): boolean {
        return true;
    }

    public getId(): string {
        return this.id;
    }

    public needsUsernameChange(): boolean {
        return false;
    }

    public usernameChangesBlockedSeenActionId(): string | null {
        return null;
    }

    public reportingDisabledSeenActionId(): string | null {
        return null;
    }

    public getUsername(): string {
        return this.username;
    }

    public getPreferences(): IUserPreferences {
        return null;
    }

    public setPreferences(_preferences: IUserPreferences) {
        throw new Error('Anonymous users do not support preferences.');
    }

    /** An anonymous user's preferences stay in their browser, so this is what their client said when it connected. */
    public getCardLanguage(): CardLanguage {
        return this.cardLanguage;
    }

    public override getShowWelcomeMessage(): boolean {
        return false;
    }

    public override getUndoPopupSeenDate(): Date | null {
        return null;
    }

    public override getTimerPopupSeenDate(): Date | null {
        return null;
    }

    public getModeration(): IModerationAction | null {
        return null;
    }

    public toJSON(): Record<string, any> {
        return {
            id: this.getId(),
            username: this.getUsername(),
            isAuthenticated: this.isAuthenticatedUser(),
            isAnonymousUser: this.isAnonymousUser(),
            preferences: this.getPreferences(),
        };
    }
}