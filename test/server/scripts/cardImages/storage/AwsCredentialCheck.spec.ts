import { CardImagesError } from '../../../../../server/scripts/cardImages/CardImagesErrors';
import { CardImagesLog } from '../../../../../server/scripts/cardImages/CardImagesLog';
import { CardImagesExitCode } from '../../../../../server/scripts/cardImages/CardImagesOptions';
import type { IAwsCredentialCheckDependencies, IAwsIdentity } from '../../../../../server/scripts/cardImages/storage/AwsCredentialCheck';
import { AwsCredentialProblem, checkAwsCredentialsAsync, classifyAwsCredentialError } from '../../../../../server/scripts/cardImages/storage/AwsCredentialCheck';
import { CardImageStoreProvider } from '../../../../../server/scripts/cardImages/storage/CardImageStoreProvider';

describe('The AWS credential check', function() {
    const identity: IAwsIdentity = { account: '123456789012', arn: 'arn:aws:sts::123456789012:assumed-role/Developer/someone' };

    function awsError(name: string, message = `${name} happened`): Error {
        return Object.assign(new Error(message), { name });
    }

    const ssoExpired = awsError('CredentialsProviderError', 'The SSO session associated with this profile has expired or is otherwise invalid.');

    /** Fake STS answers, one per call (the last repeats), and a fake `aws sso login`. */
    function fakeDependencies(answers: (IAwsIdentity | Error)[], loginSucceeds = true) {
        const calls = { identity: 0, login: [] as (string | undefined)[] };
        const dependencies: IAwsCredentialCheckDependencies = {
            getCallerIdentityAsync: () => {
                const answer = answers[Math.min(calls.identity++, answers.length - 1)];
                return answer instanceof Error ? Promise.reject(answer) : Promise.resolve(answer);
            },
            runSsoLogin: (awsProfile) => {
                calls.login.push(awsProfile);
                return loginSucceeds;
            },
        };
        return { calls, dependencies };
    }

    let output: string[];
    let log: CardImagesLog;

    beforeEach(function() {
        output = [];
        log = new CardImagesLog(false, (line) => output.push(line));
    });

    async function failureOf(promise: Promise<unknown>): Promise<CardImagesError> {
        try {
            await promise;
        } catch (error) {
            expect(error).toBeInstanceOf(CardImagesError);
            expect((error as CardImagesError).exitCode).toBe(CardImagesExitCode.StartupFailed);
            return error as CardImagesError;
        }
        throw new Error('Expected the check to fail');
    }

    it('passes with working credentials', async function() {
        const { calls, dependencies } = fakeDependencies([identity]);

        expect(await checkAwsCredentialsAsync({ autoLogin: true, bucket: 'b' }, dependencies, log)).toEqual(identity);
        expect(calls.login).toEqual([]);
        expect(output).toEqual([]);
    });

    it('signs in through SSO when the session has expired, then checks again', async function() {
        const { calls, dependencies } = fakeDependencies([ssoExpired, identity]);

        expect(await checkAwsCredentialsAsync({ awsProfile: 'karabast', autoLogin: true, bucket: 'b' }, dependencies, log)).toEqual(identity);
        expect(calls.login).toEqual(['karabast']);
        expect(output).toEqual([
            '! The AWS SSO session has expired. Running aws sso login; a browser window will open to confirm.',
            '  · AWS SSO login succeeded.',
        ]);
    });

    it('stops when the SSO login fails', async function() {
        const { dependencies } = fakeDependencies([ssoExpired], false);

        const error = await failureOf(checkAwsCredentialsAsync({ awsProfile: 'karabast', autoLogin: true, bucket: 'b' }, dependencies, log));

        expect(error.message).toBe('aws sso login didn\'t succeed (profile karabast). Run it yourself and try again.');
    });

    it('stops when the credentials still fail after signing in', async function() {
        const { dependencies } = fakeDependencies([ssoExpired, awsError('AccessDenied')]);

        const error = await failureOf(checkAwsCredentialsAsync({ autoLogin: true, bucket: 'karabast-data' }, dependencies, log));

        expect(error.message).toBe('The AWS credentials work, but may not call sts:GetCallerIdentity or use s3://karabast-data/. Check the IAM policy.');
    });

    it('doesn\'t sign in with --no-auto-login', async function() {
        const { calls, dependencies } = fakeDependencies([ssoExpired]);

        const error = await failureOf(checkAwsCredentialsAsync({ autoLogin: false, bucket: 'b' }, dependencies, log));

        expect(calls.login).toEqual([]);
        expect(error.message).toBe(`The AWS SSO session has expired or is missing (${ssoExpired.message}). Run aws sso login and try again, or leave off --no-auto-login to be offered it.`);
    });

    it('explains missing credentials without offering a login', async function() {
        const { calls, dependencies } = fakeDependencies([awsError('CredentialsProviderError', 'Could not load credentials from any providers')]);

        const error = await failureOf(checkAwsCredentialsAsync({ autoLogin: true, bucket: 'b' }, dependencies, log));

        expect(calls.login).toEqual([]);
        expect(error.message).toBe('No AWS credentials found. Sign in with aws sso login, set credentials in the environment, or pass --aws-profile NAME.');
    });

    it('sorts AWS errors into the cases it explains', function() {
        expect(classifyAwsCredentialError(awsError('UnauthorizedException'))).toBe(AwsCredentialProblem.SsoSessionExpired);
        expect(classifyAwsCredentialError(ssoExpired)).toBe(AwsCredentialProblem.SsoSessionExpired);
        expect(classifyAwsCredentialError(awsError('TokenProviderError', 'Could not load credentials'))).toBe(AwsCredentialProblem.NoCredentials);
        expect(classifyAwsCredentialError(awsError('ExpiredToken'))).toBe(AwsCredentialProblem.TokenExpired);
        expect(classifyAwsCredentialError(awsError('SignatureDoesNotMatch'))).toBe(AwsCredentialProblem.InvalidCredentials);
        expect(classifyAwsCredentialError(awsError('AccessDeniedException'))).toBe(AwsCredentialProblem.AccessDenied);
        expect(classifyAwsCredentialError(awsError('TimeoutError'))).toBe(AwsCredentialProblem.Other);
        expect(classifyAwsCredentialError('not an error')).toBe(AwsCredentialProblem.Other);
    });

    describe('store provider', function() {
        it('checks the credentials once, before the first store is handed out', async function() {
            const { calls, dependencies } = fakeDependencies([identity]);
            const provider = new CardImageStoreProvider({ bucket: 'karabast-data', autoLogin: true }, log, dependencies);

            const [first, second] = await Promise.all([provider.getStoreAsync(), provider.getStoreAsync()]);

            expect(first).toBe(second);
            expect(first.bucket).toBe('karabast-data');
            expect(calls.identity).toBe(1);
            expect(output).toEqual([`  · AWS identity: ${identity.arn}`]);
        });

        it('doesn\'t check credentials for a local endpoint', async function() {
            const { calls, dependencies } = fakeDependencies([awsError('CredentialsProviderError')]);
            const provider = new CardImageStoreProvider({ bucket: 'karabast-data-local', endpoint: 'http://localhost:9090', autoLogin: true }, log, dependencies);

            expect((await provider.getStoreAsync()).bucket).toBe('karabast-data-local');
            expect(calls.identity).toBe(0);
        });

        it('hands out no store when the check fails', async function() {
            const { dependencies } = fakeDependencies([awsError('InvalidClientTokenId', 'The security token included in the request is invalid.')]);
            const provider = new CardImageStoreProvider({ bucket: 'b', awsProfile: 'karabast', autoLogin: true }, log, dependencies);

            await expectAsync(provider.getStoreAsync())
                .toBeRejectedWithError(CardImagesError, 'AWS rejected the credentials (profile karabast) (The security token included in the request is invalid.). Check the environment or ~/.aws/credentials.');
        });
    });
});
