import { describeCardImageStoreContract } from '../../../../helpers/cardImages/CardImageStoreContract';
import { InMemoryCardImageStore } from '../../../../helpers/cardImages/InMemoryCardImageStore';

// The in-memory store the tool's specs use, held to the same contract as S3 (see S3CardImageStore.s3.ts).
describe('The in-memory card image store', function() {
    let store: InMemoryCardImageStore;

    beforeEach(function() {
        store = new InMemoryCardImageStore();
    });

    describeCardImageStoreContract(() => store);

    it('records each request, for specs that count them', async function() {
        await store.headAsync('a');
        await store.putAsync('a', Buffer.from('x'), { contentType: 'image/webp', cacheControl: 'no-cache', metadata: {} });
        await store.listAsync('');

        expect(store.requests).toEqual([{ operation: 'head', key: 'a' }, { operation: 'put', key: 'a' }, { operation: 'list', key: '' }]);
    });

    it('seeds an object without recording a request, with an ETag of the spec\'s choosing', async function() {
        store.seedObject('cards/IC27/en/standard/large/001.webp', Buffer.from('x'), { etag: '"abc-2"', metadata: { Status: 'preview' } });

        expect(store.requests).toEqual([]);
        expect(await store.headAsync('cards/IC27/en/standard/large/001.webp')).toEqual(jasmine.objectContaining({ etag: '"abc-2"', metadata: { status: 'preview' } }));
        expect(store.keys).toEqual(['cards/IC27/en/standard/large/001.webp']);
    });
});
