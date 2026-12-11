import { randomUUID } from 'node:crypto';
import type { S3Client } from '@aws-sdk/client-s3';
import { CreateBucketCommand, PutBucketVersioningCommand } from '@aws-sdk/client-s3';
import { createCardImageS3Client, S3CardImageStore } from '../../../../../server/scripts/cardImages/storage/S3CardImageStore';
import { describeCardImageStoreContract } from '../../../../helpers/cardImages/CardImageStoreContract';

// The S3 store against S3Mock, held to the same contract as the in-memory store the tool's specs use.
// Not part of `npm test`: run `docker compose up -d s3mock`, then `npm run test-card-images-s3`.
// CARD_IMAGES_S3_ENDPOINT points it at another S3-compatible endpoint.
describe('The S3 card image store, against S3Mock', function() {
    const endpoint = process.env.CARD_IMAGES_S3_ENDPOINT ?? 'http://localhost:9090';

    let client: S3Client;
    let store: S3CardImageStore;

    beforeAll(async function() {
        client = createCardImageS3Client({ endpoint });
        const bucket = `card-images-spec-${randomUUID()}`;
        try {
            await client.send(new CreateBucketCommand({ Bucket: bucket }));
        } catch (error) {
            throw new Error(`Couldn't create a bucket at ${endpoint} (${(error as Error).message}). Start S3Mock with: docker compose up -d s3mock`);
        }
        await client.send(new PutBucketVersioningCommand({ Bucket: bucket, VersioningConfiguration: { Status: 'Enabled' } }));

        // Two objects per listing page, so the contract's listings span several pages.
        store = new S3CardImageStore(client, bucket, 2);
    });

    afterAll(function() {
        client?.destroy();
    });

    describeCardImageStoreContract(() => store, {
        pending: {
            // S3 makes the copy the current version (AWS's documented way to restore one). S3Mock 5.2.3 answers with
            // the source version's ETag and version id and writes nothing. Copies to another key work, so restore
            // (BE6) can be tried locally only through a copy to a scratch key.
            'restores an earlier version by copying it over the current one':
                'S3Mock 5.2.3 ignores a copy of an earlier version onto its own key',
        },
    });
});
