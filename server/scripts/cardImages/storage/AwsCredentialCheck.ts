import { spawnSync } from 'node:child_process';
import { GetCallerIdentityCommand, STSClient } from '@aws-sdk/client-sts';
import { CardImagesError } from '../CardImagesErrors';
import type { CardImagesLog } from '../CardImagesLog';
import { CardImagesExitCode } from '../CardImagesOptions';

/**
 * The check the tool makes before its first S3 request, as the Python script does: ask AWS who the
 * credentials belong to, and if the SSO session has expired, offer `aws sso login` and ask again.
 * A failure stops the run with exit code 2 and says what to do.
 */

export interface IAwsIdentity {
    account?: string;
    arn?: string;
}

/** The calls the check makes, replaceable in specs. */
export interface IAwsCredentialCheckDependencies {

    /** Asks STS who the credentials belong to. Uses a new client each time, so credentials refreshed by a login are picked up. */
    getCallerIdentityAsync(awsProfile?: string): Promise<IAwsIdentity>;

    /** Runs `aws sso login` in the terminal and returns true if it succeeded. */
    runSsoLogin(awsProfile?: string): boolean;
}

export interface IAwsCredentialCheckOptions {
    awsProfile?: string;
    autoLogin: boolean;
    bucket: string;
}

/** Why a credential check failed. */
export enum AwsCredentialProblem {
    NoCredentials = 'noCredentials',
    SsoSessionExpired = 'ssoSessionExpired',
    TokenExpired = 'tokenExpired',
    InvalidCredentials = 'invalidCredentials',
    AccessDenied = 'accessDenied',
    Other = 'other',
}

const credentialProviderErrorNames = new Set(['CredentialsProviderError', 'TokenProviderError']);
const tokenExpiredErrorNames = new Set(['ExpiredToken', 'ExpiredTokenException']);
const invalidCredentialErrorNames = new Set(['InvalidClientTokenId', 'SignatureDoesNotMatch', 'AuthFailure']);
const accessDeniedErrorNames = new Set(['AccessDenied', 'AccessDeniedException']);

/** Sorts an error from the AWS SDK into the cases the check explains differently. */
export function classifyAwsCredentialError(error: unknown): AwsCredentialProblem {
    const name = (error as Error)?.name ?? '';
    const message = (error as Error)?.message ?? '';

    if (name === 'UnauthorizedException' || (credentialProviderErrorNames.has(name) && (/\bsso\b/i).test(message))) {
        return AwsCredentialProblem.SsoSessionExpired;
    }
    if (credentialProviderErrorNames.has(name)) {
        return AwsCredentialProblem.NoCredentials;
    }
    if (tokenExpiredErrorNames.has(name)) {
        return AwsCredentialProblem.TokenExpired;
    }
    if (invalidCredentialErrorNames.has(name)) {
        return AwsCredentialProblem.InvalidCredentials;
    }
    if (accessDeniedErrorNames.has(name)) {
        return AwsCredentialProblem.AccessDenied;
    }
    return AwsCredentialProblem.Other;
}

/** Checks the credentials, signing in through SSO if that's needed and allowed. Throws a {@link CardImagesError} otherwise. */
export async function checkAwsCredentialsAsync(
    options: IAwsCredentialCheckOptions,
    dependencies: IAwsCredentialCheckDependencies,
    log: CardImagesLog
): Promise<IAwsIdentity> {
    try {
        return await dependencies.getCallerIdentityAsync(options.awsProfile);
    } catch (error) {
        if (classifyAwsCredentialError(error) !== AwsCredentialProblem.SsoSessionExpired || !options.autoLogin) {
            throw credentialFailure(error, options);
        }
    }

    log.warn('The AWS SSO session has expired. Running aws sso login; a browser window will open to confirm.');
    if (!dependencies.runSsoLogin(options.awsProfile)) {
        throw new CardImagesError(
            `aws sso login didn't succeed${profileNote(options)}. Run it yourself and try again.`,
            CardImagesExitCode.StartupFailed
        );
    }

    try {
        const identity = await dependencies.getCallerIdentityAsync(options.awsProfile);
        log.info('AWS SSO login succeeded.');
        return identity;
    } catch (error) {
        throw credentialFailure(error, options);
    }
}

/** The real calls: STS through the AWS SDK, and the AWS CLI for signing in. */
export function createAwsCredentialCheckDependencies(log: CardImagesLog, region = process.env.AWS_REGION ?? 'us-east-1'): IAwsCredentialCheckDependencies {
    return {
        getCallerIdentityAsync: async (awsProfile) => {
            const client = new STSClient({ region, profile: awsProfile });
            try {
                const response = await client.send(new GetCallerIdentityCommand({}));
                return { account: response.Account, arn: response.Arn };
            } finally {
                client.destroy();
            }
        },
        runSsoLogin: (awsProfile) => {
            const result = spawnSync('aws', ['sso', 'login', ...(awsProfile ? ['--profile', awsProfile] : [])], { stdio: 'inherit' });
            if (result.error) {
                log.warn(`Couldn't run the AWS CLI (${result.error.message}). Install AWS CLI v2, or run aws sso login yourself.`);
                return false;
            }
            return result.status === 0;
        },
    };
}

function credentialFailure(error: unknown, options: IAwsCredentialCheckOptions): CardImagesError {
    const detail = (error as Error)?.message ?? String(error);
    const profile = profileNote(options);
    const messages = new Map<AwsCredentialProblem, string>([
        [AwsCredentialProblem.NoCredentials, `No AWS credentials found${profile}. Sign in with aws sso login, set credentials in the environment, or pass --aws-profile NAME.`],
        [AwsCredentialProblem.SsoSessionExpired, `The AWS SSO session${profile} has expired or is missing (${detail}). Run aws sso login and try again, or leave off --no-auto-login to be offered it.`],
        [AwsCredentialProblem.TokenExpired, `The AWS session token${profile} has expired. Refresh it and try again.`],
        [AwsCredentialProblem.InvalidCredentials, `AWS rejected the credentials${profile} (${detail}). Check the environment or ~/.aws/credentials.`],
        [AwsCredentialProblem.AccessDenied, `The AWS credentials${profile} work, but may not call sts:GetCallerIdentity or use s3://${options.bucket}/. Check the IAM policy.`],
        [AwsCredentialProblem.Other, `The AWS credential check failed${profile}: ${detail}`],
    ]);

    return new CardImagesError(messages.get(classifyAwsCredentialError(error)), CardImagesExitCode.StartupFailed);
}

function profileNote(options: IAwsCredentialCheckOptions): string {
    return options.awsProfile ? ` (profile ${options.awsProfile})` : '';
}
