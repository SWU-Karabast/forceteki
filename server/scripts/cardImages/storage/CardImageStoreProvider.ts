import type { CardImagesLog } from '../CardImagesLog';
import type { IAwsCredentialCheckDependencies } from './AwsCredentialCheck';
import { checkAwsCredentialsAsync, createAwsCredentialCheckDependencies } from './AwsCredentialCheck';
import type { ICardImageStore } from './ICardImageStore';
import { createCardImageS3Client, S3CardImageStore } from './S3CardImageStore';

export interface ICardImageStoreProviderOptions {
    bucket: string;
    endpoint?: string;
    awsProfile?: string;
    autoLogin: boolean;
}

/**
 * Hands out the run's store, checking the AWS credentials before the first one, so stages that
 * never touch S3 (a run with `--to download`, for example) need no credentials at all. A local
 * endpoint isn't checked: S3Mock accepts any credentials.
 */
export class CardImageStoreProvider {
    private readonly options: ICardImageStoreProviderOptions;
    private readonly log: CardImagesLog;
    private readonly credentialDependencies: IAwsCredentialCheckDependencies;
    private storePromise: Promise<ICardImageStore> | null = null;

    public constructor(options: ICardImageStoreProviderOptions, log: CardImagesLog, credentialDependencies?: IAwsCredentialCheckDependencies) {
        this.options = options;
        this.log = log;
        this.credentialDependencies = credentialDependencies ?? createAwsCredentialCheckDependencies(log);
    }

    public getStoreAsync(): Promise<ICardImageStore> {
        this.storePromise ??= this.createStoreAsync();
        return this.storePromise;
    }

    private async createStoreAsync(): Promise<ICardImageStore> {
        if (!this.options.endpoint) {
            const identity = await checkAwsCredentialsAsync(this.options, this.credentialDependencies, this.log);
            this.log.info(`AWS identity: ${identity.arn ?? 'unknown'}`);
        }

        const client = createCardImageS3Client({ endpoint: this.options.endpoint, awsProfile: this.options.awsProfile });
        return new S3CardImageStore(client, this.options.bucket);
    }
}
