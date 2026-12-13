import { CardImageFace } from '../../../../../server/utils/cardImages/CardImageKeys';
import { getCardImageSetConfig } from '../../../../../server/utils/cardImages/CardImageSetConfig';
import { defaultSourceHttpSettings } from '../../../../../server/scripts/cardImages/CardImagesOptions';
import { SourceHttp } from '../../../../../server/scripts/cardImages/sources/SourceHttp';
import { SourceImageError, SourceImageOutcome } from '../../../../../server/scripts/cardImages/sources/SourceImage';
import { SwudbApiError, SwudbApiProblem } from '../../../../../server/scripts/cardImages/sources/SwudbApi';
import { SwudbClient } from '../../../../../server/scripts/cardImages/sources/SwudbClient';
import { FakeHttpClient } from '../../../../helpers/server/FakeHttpClient';
import type { IFakeHttpResponse } from '../../../../helpers/server/FakeHttpClient';
import { TestScheduler } from '../../../../helpers/server/TestScheduler';
import getAllSetsFixture from '../fixtures/swudbGetAllSets.json';
import getSetInfoFixture from '../fixtures/swudbGetSetInfoIC27.json';

describe('The swudb client', function() {
    const imageRoot = 'https://swudb.com/images';
    const getAllSetsUrl = 'https://swudb.com/api/card/getAllSets';
    const getSetInfoUrl = 'https://swudb.com/api/card/getSetInfo';

    let httpClient: FakeHttpClient;
    let swudb: SwudbClient;

    beforeEach(function() {
        httpClient = new FakeHttpClient();
        httpClient.setDefaultResponse({ status: 404, rawBody: '' });

        // One attempt per request, so a failure needs no virtual time; SourceHttp's own spec covers retries.
        swudb = new SwudbClient(new SourceHttp(httpClient, new TestScheduler(), { ...defaultSourceHttpSettings, attempts: 1 }));
    });

    function image(name: string, headers: Record<string, string> = {}): IFakeHttpResponse {
        return { rawBody: name, headers: { 'Content-Type': 'image/png', ...headers } };
    }

    /** Answers each of the image paths with an image whose bytes are its path. */
    function serveImages(...paths: string[]): void {
        for (const path of paths) {
            httpClient.setResponse(imageRoot + path, image(path));
        }
    }

    function requestedPaths(): string[] {
        return httpClient.requests.map((request) => request.url.replace(imageRoot, ''));
    }

    function bytesByFace(faces: Map<CardImageFace, { bytes: Buffer }>): Record<string, string> {
        return Object.fromEntries(Array.from(faces, ([face, downloaded]) => [face, downloaded.bytes.toString()]));
    }

    async function apiErrorOf(promise: Promise<unknown>): Promise<SwudbApiError> {
        try {
            await promise;
        } catch (error) {
            expect(error).toBeInstanceOf(SwudbApiError);
            return error as SwudbApiError;
        }
        throw new Error('Expected a SwudbApiError');
    }

    describe('list of sets', function() {
        it('reads every set with its children', async function() {
            httpClient.setResponse(getAllSetsUrl, { body: getAllSetsFixture });

            const sets = await swudb.getAllSetsAsync();

            expect(sets.map((set) => set.code)).toEqual(['WAR', 'HMW', 'IC27']);
            expect(sets[0]).toEqual({ code: 'WAR', name: 'Galaxy at War', cardCount: null, previewedCount: 0, children: [] });
            expect(sets[1].children.map((child) => child.code)).toEqual(['THMW', 'HMWP']);
            expect(httpClient.requests[0].method).toBe('GET');
            expect(httpClient.requests[0].headers.Accept).toBe('application/json');
        });

        it('explains an answer whose shape has changed', async function() {
            httpClient.setResponse(getAllSetsUrl, { body: [{ expansionAbbreviation: 'IC27', expansionName: 'Icons', cardCount: 194, children: [] }] });

            const error = await apiErrorOf(swudb.getAllSetsAsync());

            expect(error.problem).toBe(SwudbApiProblem.ShapeChanged);
            expect(error.message).toMatch(/^swudb's getAllSets API changed shape: .*previewedCount/);
        });

        it('explains an answer that isn\'t JSON, such as a Cloudflare challenge', async function() {
            httpClient.setResponse(getAllSetsUrl, { rawBody: '<html>Just a moment...</html>', headers: { 'Content-Type': 'text/html' } });

            const error = await apiErrorOf(swudb.getAllSetsAsync());

            expect(error.problem).toBe(SwudbApiProblem.NotJson);
            expect(error.message).toBe('swudb\'s getAllSets API didn\'t answer with JSON (text/html): "<html>Just a moment...</html>"');
        });

        it('explains a status other than 200', async function() {
            httpClient.setResponse(getAllSetsUrl, { status: 403, rawBody: 'Forbidden' });

            const error = await apiErrorOf(swudb.getAllSetsAsync());

            expect(error.problem).toBe(SwudbApiProblem.HttpStatus);
            expect(error.message).toBe('swudb\'s getAllSets API answered HTTP 403');
        });

        it('explains an API that can\'t be reached', async function() {
            httpClient.setResponse(getAllSetsUrl, { networkError: true });

            const error = await apiErrorOf(swudb.getAllSetsAsync());

            expect(error.problem).toBe(SwudbApiProblem.Unreachable);
            expect(error.message).toBe(`swudb's getAllSets API couldn't be reached: ${getAllSetsUrl} failed after 1 attempt(s): fetch failed`);
        });
    });

    describe('a set\'s cards', function() {
        function serveSetInfo(edit: (response: typeof getSetInfoFixture) => void = () => undefined): void {
            const response = structuredClone(getSetInfoFixture);
            edit(response);
            httpClient.setResponse(getSetInfoUrl, { body: response });
        }

        it('reads the Normal group\'s cards in order, with tokens separate and variants left out', async function() {
            serveSetInfo();

            const setInfo = await swudb.getSetInfoAsync('IC27');

            expect(httpClient.requests[0].method).toBe('POST');
            expect(JSON.parse(httpClient.requests[0].body)).toEqual({ expansionAbbreviation: 'IC27', fullSet: false });
            expect(setInfo.setCode).toBe('IC27');
            expect(setInfo.cards.map((card) => card.number)).toEqual([1, 9, 13, 14, 83]);
            expect(setInfo.cards[0]).toEqual({
                number: 1,
                name: 'Darth Vader',
                frontImagePath: '/cards/IC27/001.png',
                backImagePath: '/cards/IC27/001-back.png',
                isFrontPortrait: false,
                isBackPortrait: true,
            });
            expect(setInfo.cards[1].backImagePath).toBeUndefined();
            expect(setInfo.tokens).toEqual([
                { swudbId: 'T01', name: 'Experience', frontImagePath: '/cards/IC27/T01.png' },
                { swudbId: 'T02', name: 'Shield', frontImagePath: '/cards/IC27/T02.png' },
            ]);
        });

        it('trims names and card numbers', async function() {
            serveSetInfo((response) => {
                response.printingGroups[0].printings[4].cardName = ' Padmé Amidala\n';
                response.printingGroups[0].printings[4].cardNumber = '083 ';
            });

            const setInfo = await swudb.getSetInfoAsync('IC27');

            expect(setInfo.cards[4]).toEqual(jasmine.objectContaining({ number: 83, name: 'Padmé Amidala' }));
        });

        it('has no cards for a set with nothing revealed', async function() {
            httpClient.setResponse(getSetInfoUrl, { body: { expansionAbbreviation: 'WAR', printingGroups: [] } });

            expect(await swudb.getSetInfoAsync('WAR')).toEqual({ setCode: 'WAR', cards: [], tokens: [] });
        });

        it('refuses an answer for another set', async function() {
            serveSetInfo((response) => response.expansionAbbreviation = 'TWI');

            const error = await apiErrorOf(swudb.getSetInfoAsync('IC27'));

            expect(error.problem).toBe(SwudbApiProblem.WrongSet);
            expect(error.message).toBe('swudb\'s getSetInfo API (IC27) answered for set TWI');
        });

        it('refuses a set without a Normal group', async function() {
            serveSetInfo((response) => response.printingGroups = response.printingGroups.filter((group) => group.header !== 'Normal'));

            const error = await apiErrorOf(swudb.getSetInfoAsync('IC27'));

            expect(error.problem).toBe(SwudbApiProblem.NoNormalGroup);
            expect(error.message).toBe('swudb\'s getSetInfo API (IC27) has no Normal group (groups: Hyperspace, Hyperfoil, Showcase, Promo)');
        });

        it('refuses a card number it doesn\'t recognize', async function() {
            serveSetInfo((response) => response.printingGroups[0].printings[2].cardNumber = '13a');

            const error = await apiErrorOf(swudb.getSetInfoAsync('IC27'));

            expect(error.problem).toBe(SwudbApiProblem.BadCardNumber);
            expect(error.message).toBe('swudb\'s getSetInfo API (IC27) lists a card number the tool doesn\'t recognize: \'13a\' (Nute Gunray)');
        });

        it('refuses card number 0', async function() {
            serveSetInfo((response) => response.printingGroups[0].printings[2].cardNumber = '000');

            expect((await apiErrorOf(swudb.getSetInfoAsync('IC27'))).problem).toBe(SwudbApiProblem.BadCardNumber);
        });

        it('refuses a card listed twice', async function() {
            serveSetInfo((response) => response.printingGroups[0].printings[3].cardNumber = '13');

            const error = await apiErrorOf(swudb.getSetInfoAsync('IC27'));

            expect(error.problem).toBe(SwudbApiProblem.DuplicateCard);
            expect(error.message).toBe('swudb\'s getSetInfo API (IC27) lists card 13 more than once');
        });

        it('refuses an image path that isn\'t a path', async function() {
            serveSetInfo((response) => response.printingGroups[0].printings[0].backImagePath = 'https://elsewhere.example/001-back.png');

            const error = await apiErrorOf(swudb.getSetInfoAsync('IC27'));

            expect(error.problem).toBe(SwudbApiProblem.ShapeChanged);
            expect(error.message).toContain('must be empty or a path starting with /');
        });
    });

    describe('images', function() {
        it('downloads an image with its version', async function() {
            httpClient.setResponse(`${imageRoot}/cards/IC27/083.png`, image('padme', { ETag: '"v1"', 'Last-Modified': 'Sat, 05 Dec 2026 10:00:00 GMT' }));

            const result = await swudb.getImageAsync('/cards/IC27/083.png');

            expect(result.outcome).toBe(SourceImageOutcome.Downloaded);
            expect(result.image).toEqual({
                url: `${imageRoot}/cards/IC27/083.png`,
                bytes: Buffer.from('padme'),
                etag: '"v1"',
                lastModified: 'Sat, 05 Dec 2026 10:00:00 GMT',
            });
        });

        it('asks whether an image has changed since the copy held', async function() {
            httpClient.setResponse(`${imageRoot}/cards/IC27/083.png`, { status: 304 });

            const result = await swudb.getImageAsync('/cards/IC27/083.png', '"v1"');

            expect(result).toEqual({ outcome: SourceImageOutcome.NotModified });
            expect(httpClient.requests[0].headers['If-None-Match']).toBe('"v1"');
        });

        it('reports a missing image as not found', async function() {
            expect(await swudb.getImageAsync('/cards/IC27/199.png')).toEqual({ outcome: SourceImageOutcome.NotFound });
        });

        it('treats a refusal as an error, not a missing card', async function() {
            httpClient.setResponse(`${imageRoot}/cards/IC27/083.png`, { status: 403, rawBody: 'Forbidden' });

            await expectAsync(swudb.getImageAsync('/cards/IC27/083.png'))
                .toBeRejectedWithError(SourceImageError, `${imageRoot}/cards/IC27/083.png answered HTTP 403`);
        });

        it('treats a page served in place of an image as an error', async function() {
            httpClient.setResponse(`${imageRoot}/cards/IC27/083.png`, { rawBody: '<html></html>', headers: { 'Content-Type': 'text/html; charset=utf-8' } });

            await expectAsync(swudb.getImageAsync('/cards/IC27/083.png'))
                .toBeRejectedWithError(SourceImageError, `${imageRoot}/cards/IC27/083.png answered with text/html; charset=utf-8 instead of an image`);
        });

        it('treats an empty image as an error', async function() {
            httpClient.setResponse(`${imageRoot}/cards/IC27/083.png`, image(''));

            await expectAsync(swudb.getImageAsync('/cards/IC27/083.png'))
                .toBeRejectedWithError(SourceImageError, `${imageRoot}/cards/IC27/083.png answered with an empty image`);
        });
    });

    describe('probing for a card', function() {
        const ic27 = getCardImageSetConfig('IC27');

        it('stores a card that isn\'t a leader candidate from its plain image alone', async function() {
            serveImages('/cards/IC27/083.png');

            const card = await swudb.probeCardAsync('IC27', ic27, 83);

            expect(bytesByFace(card.faces)).toEqual({ [CardImageFace.Primary]: '/cards/IC27/083.png' });
            expect(requestedPaths()).toEqual(['/cards/IC27/083.png']);
        });

        it('finds nothing for a number with no image', async function() {
            expect(await swudb.probeCardAsync('IC27', ic27, 199)).toBeNull();
            expect(requestedPaths()).toEqual(['/cards/IC27/199.png']);
        });

        it('finds a leader\'s other face as -portrait, storing the plain image as its base', async function() {
            serveImages('/cards/IC27/001.png', '/cards/IC27/001-portrait.png');

            const card = await swudb.probeCardAsync('IC27', ic27, 1);

            expect(bytesByFace(card.faces)).toEqual({ [CardImageFace.Base]: '/cards/IC27/001.png', [CardImageFace.Primary]: '/cards/IC27/001-portrait.png' });
            expect(requestedPaths()).toEqual(['/cards/IC27/001.png', '/cards/IC27/001-portrait.png']);
        });

        it('falls back to -back for a leader\'s other face', async function() {
            serveImages('/cards/IC27/001.png', '/cards/IC27/001-back.png');

            const card = await swudb.probeCardAsync('IC27', ic27, 1);

            expect(bytesByFace(card.faces)).toEqual({ [CardImageFace.Base]: '/cards/IC27/001.png', [CardImageFace.Primary]: '/cards/IC27/001-back.png' });
            expect(requestedPaths()).toEqual(['/cards/IC27/001.png', '/cards/IC27/001-portrait.png', '/cards/IC27/001-back.png']);
        });

        it('stores a leader candidate with no other face as a plain card', async function() {
            serveImages('/cards/IC27/014.png');

            const card = await swudb.probeCardAsync('IC27', ic27, 14);

            expect(bytesByFace(card.faces)).toEqual({ [CardImageFace.Primary]: '/cards/IC27/014.png' });
        });

        it('probes only numbers up to the leader limit given', async function() {
            serveImages('/cards/IC27/014.png', '/cards/IC27/014-portrait.png');

            await swudb.probeCardAsync('IC27', { ...ic27, leaderProbeLimit: 10 }, 14);

            expect(requestedPaths()).toEqual(['/cards/IC27/014.png']);
        });

        it('stores a leader with two landscape faces as base and second base (TWI #17)', async function() {
            serveImages('/cards/TWI/017.png', '/cards/TWI/017-back.png');

            const card = await swudb.probeCardAsync('TWI', getCardImageSetConfig('TWI'), 17);

            expect(bytesByFace(card.faces)).toEqual({ [CardImageFace.Base]: '/cards/TWI/017.png', [CardImageFace.SecondBase]: '/cards/TWI/017-back.png' });
        });

        it('probes a set\'s extra leader above the leader limit (IBH #53), and not its neighbours', async function() {
            const ibh = getCardImageSetConfig('IBH');
            serveImages('/cards/IBH/053.png', '/cards/IBH/053-portrait.png', '/cards/IBH/054.png');

            const leader = await swudb.probeCardAsync('IBH', ibh, 53);
            await swudb.probeCardAsync('IBH', ibh, 54);

            expect(leader.faces.size).toBe(2);
            expect(requestedPaths()).toEqual(['/cards/IBH/053.png', '/cards/IBH/053-portrait.png', '/cards/IBH/054.png']);
        });

        it('tries each of a set\'s number widths, and the width that worked first for the leader face (TS26)', async function() {
            serveImages('/cards/TS26/1.png', '/cards/TS26/01-portrait.png');

            const card = await swudb.probeCardAsync('TS26', getCardImageSetConfig('TS26'), 1);

            expect(bytesByFace(card.faces)).toEqual({ [CardImageFace.Base]: '/cards/TS26/1.png', [CardImageFace.Primary]: '/cards/TS26/01-portrait.png' });
            expect(requestedPaths()).toEqual([
                '/cards/TS26/01.png',
                '/cards/TS26/1.png',
                '/cards/TS26/1-portrait.png',
                '/cards/TS26/1-back.png',
                '/cards/TS26/01-portrait.png',
            ]);
        });

        it('stops on an error rather than counting the card as missing', async function() {
            httpClient.setResponse(`${imageRoot}/cards/IC27/083.png`, { status: 403 });

            await expectAsync(swudb.probeCardAsync('IC27', ic27, 83)).toBeRejectedWithError(SourceImageError);
        });
    });

    describe('token images', function() {
        it('tries the token set, the token set without the T, then the set itself', async function() {
            serveImages('/cards/IC27/T01.png');

            const result = await swudb.getTokenImageAsync('IC27', 'T01');

            expect(result.image.bytes.toString()).toBe('/cards/IC27/T01.png');
            expect(result.triedUrls).toEqual([
                `${imageRoot}/cards/TIC27/T01.png`,
                `${imageRoot}/cards/TIC27/01.png`,
                `${imageRoot}/cards/IC27/T01.png`,
            ]);
        });

        it('stops at the first place with the image', async function() {
            serveImages('/cards/TSOR/T01.png', '/cards/SOR/T01.png');

            const result = await swudb.getTokenImageAsync('SOR', 'T01');

            expect(result.image.bytes.toString()).toBe('/cards/TSOR/T01.png');
            expect(requestedPaths()).toEqual(['/cards/TSOR/T01.png']);
        });

        it('lists every URL tried when none has the image', async function() {
            const result = await swudb.getTokenImageAsync('IC27', 'T09');

            expect(result.image).toBeNull();
            expect(result.triedUrls.length).toBe(3);
        });
    });
});
