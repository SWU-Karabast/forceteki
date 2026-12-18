import { CardImageLocale } from '../../../../../server/utils/cardImages/CardImageKeys';
import { defaultSourceHttpSettings } from '../../../../../server/scripts/cardImages/CardImagesOptions';
import { FfgClient, FfgRequestError } from '../../../../../server/scripts/cardImages/sources/FfgClient';
import { SourceHttp } from '../../../../../server/scripts/cardImages/sources/SourceHttp';
import { SourceImageOutcome } from '../../../../../server/scripts/cardImages/sources/SourceImage';
import { FakeHttpClient } from '../../../../helpers/server/FakeHttpClient';
import { TestScheduler } from '../../../../helpers/server/TestScheduler';

describe('The FFG card database client', function() {
    const apiUrl = 'https://admin.starwarsunlimited.com/api/cards';
    const cdn = 'https://cdn.starwarsunlimited.com';

    let httpClient: FakeHttpClient;
    let ffg: FfgClient;

    beforeEach(function() {
        httpClient = new FakeHttpClient();
        ffg = new FfgClient(new SourceHttp(httpClient, new TestScheduler(), { ...defaultSourceHttpSettings, attempts: 1 }));
    });

    function art(url: string | null) {
        return { data: url === null ? null : { attributes: { url } } };
    }

    /** An entry as FFG lists it, with only the fields the tool reads. */
    function entry(cardNumber: number, fields: { back?: string; variantOf?: boolean; type?: string; front?: string | null } = {}) {
        return {
            id: cardNumber,
            attributes: {
                cardNumber,
                variantOf: { data: fields.variantOf ? { id: 1 } : null },
                type: { data: { attributes: { value: fields.type ?? 'Unit' } } },
                artFront: art(fields.front === undefined ? `${cdn}/${cardNumber}-fr.png` : fields.front),
                artBack: art(fields.back ?? null),
            },
        };
    }

    function page(entries: unknown[], pageCount: number) {
        return { body: { data: entries, meta: { pagination: { page: 1, pageSize: 100, pageCount, total: entries.length } } } };
    }

    function pageUrl(pageNumber: number): string {
        return `${apiUrl}?filters[expansion][code]=IC27&locale=fr&pagination[page]=${pageNumber}&pagination[pageSize]=100`;
    }

    describe('set index', function() {
        it('reads every page of a set\'s original printings', async function() {
            httpClient.setResponse('pagination[page]=1&', page([entry(1, { back: `${cdn}/1-back-fr.png`, type: 'Leader' }), entry(2)], 2));
            httpClient.setResponse('pagination[page]=2&', page([entry(150)], 2));

            const index = await ffg.getSetIndexAsync('IC27', CardImageLocale.French);

            expect(httpClient.requests.map((request) => request.url)).toEqual([pageUrl(1), pageUrl(2)]);
            expect(index.complete).toBeTrue();
            expect(index.warning).toBeUndefined();
            expect(Array.from(index.cards)).toEqual([
                [1, { frontUrl: `${cdn}/1-fr.png`, backUrl: `${cdn}/1-back-fr.png` }],
                [2, { frontUrl: `${cdn}/2-fr.png` }],
                [150, { frontUrl: `${cdn}/150-fr.png` }],
            ]);
        });

        it('skips variants, tokens, entries with no art and entries it can\'t read', async function() {
            httpClient.setResponse(pageUrl(1), page([
                entry(1, { variantOf: true }),
                entry(2, { type: 'Token' }),
                entry(3, { front: null }),
                { attributes: { cardNumber: 'four' } },
                entry(5),
            ], 1));

            const index = await ffg.getSetIndexAsync('IC27', CardImageLocale.French);

            expect(Array.from(index.cards.keys())).toEqual([5]);
        });

        it('reads a set once per run', async function() {
            httpClient.setResponse(pageUrl(1), page([entry(1)], 1));

            await ffg.getSetIndexAsync('IC27', CardImageLocale.French);
            await ffg.getSetIndexAsync('IC27', CardImageLocale.French);

            expect(httpClient.requests.length).toBe(1);
        });

        it('keeps the pages before one it couldn\'t read, with a warning', async function() {
            httpClient.setResponse('pagination[page]=1&', page([entry(1)], 3));
            httpClient.setResponse('pagination[page]=2&', { status: 403, rawBody: 'Forbidden' });

            const index = await ffg.getSetIndexAsync('IC27', CardImageLocale.French);

            expect(index.complete).toBeFalse();
            expect(Array.from(index.cards.keys())).toEqual([1]);
            expect(index.warning).toBe('The FFG index for IC27 (fr) stopped at page 2: HTTP 403. Cards on later pages get English copies for now.');
            expect(httpClient.requests.length).toBe(2);
        });

        it('warns about a page that isn\'t a card list', async function() {
            httpClient.setResponse(pageUrl(1), { rawBody: '<html>maintenance</html>' });

            const index = await ffg.getSetIndexAsync('IC27', CardImageLocale.French);

            expect(index.warning).toBe('The FFG index for IC27 (fr) stopped at page 1: the answer is not a card list. Cards on later pages get English copies for now.');
        });

        it('warns about a page it couldn\'t reach', async function() {
            httpClient.setResponse(pageUrl(1), { networkError: true });

            const index = await ffg.getSetIndexAsync('IC27', CardImageLocale.French);

            expect(index.warning).toBe(`The FFG index for IC27 (fr) stopped at page 1: ${pageUrl(1)} failed after 1 attempt(s): fetch failed. Cards on later pages get English copies for now.`);
        });
    });

    describe('token art', function() {
        const tokenUrl = `${apiUrl}?filters[cardUid][$eq]=3941784506&locale=fr`;

        it('looks a token up by its id', async function() {
            httpClient.setResponse(tokenUrl, page([entry(1, { type: 'Token', front: `${cdn}/experience-fr.png` })], 1));

            expect(await ffg.getTokenArtUrlAsync('3941784506', CardImageLocale.French)).toBe(`${cdn}/experience-fr.png`);
            expect(httpClient.requests[0].url).toBe(tokenUrl);
        });

        it('finds nothing for a token FFG doesn\'t list', async function() {
            httpClient.setResponse(tokenUrl, page([], 1));

            expect(await ffg.getTokenArtUrlAsync('3941784506', CardImageLocale.French)).toBeNull();
        });

        it('explains an answer it can\'t use', async function() {
            httpClient.setResponse(tokenUrl, { status: 403, rawBody: 'Forbidden' });
            await expectAsync(ffg.getTokenArtUrlAsync('3941784506', CardImageLocale.French))
                .toBeRejectedWithError(FfgRequestError, 'FFG\'s card database answered HTTP 403 for token 3941784506 (fr)');

            httpClient.setResponse(tokenUrl, { rawBody: 'not json' });
            await expectAsync(ffg.getTokenArtUrlAsync('3941784506', CardImageLocale.French))
                .toBeRejectedWithError(FfgRequestError, 'FFG\'s card database answered token 3941784506 (fr) with something other than a card list');
        });
    });

    it('downloads an image from the CDN', async function() {
        httpClient.setResponse(`${cdn}/1-fr.png`, { rawBody: 'png', headers: { 'Content-Type': 'image/png' } });

        const result = await ffg.getImageAsync(`${cdn}/1-fr.png`);

        expect(result.outcome).toBe(SourceImageOutcome.Downloaded);
        expect(result.image.bytes.toString()).toBe('png');
    });
});
