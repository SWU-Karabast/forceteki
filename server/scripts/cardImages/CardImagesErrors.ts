import { CardImagesExitCode } from './CardImagesOptions';

/** A failure the tool reports with a plain message, without a stack trace, and exits with its code. */
export class CardImagesError extends Error {
    public readonly exitCode: CardImagesExitCode;

    public constructor(message: string, exitCode = CardImagesExitCode.Failed) {
        super(message);
        this.name = 'CardImagesError';
        this.exitCode = exitCode;
    }
}

/** An invalid command line. Nothing has been done when it is raised. */
export class CardImagesUsageError extends CardImagesError {
    public constructor(message: string) {
        super(message, CardImagesExitCode.StartupFailed);
        this.name = 'CardImagesUsageError';
    }
}
