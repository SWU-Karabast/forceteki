import { defaultSourceHttpSettings } from '../../../../../server/scripts/cardImages/CardImagesOptions';
import { SourceHttp, SourceRequestError } from '../../../../../server/scripts/cardImages/sources/SourceHttp';
import { FakeHttpClient } from '../../../../helpers/server/FakeHttpClient';
import { TestScheduler } from '../../../../helpers/server/TestScheduler';

describe('Requests to the card image sources', function() {
    const url = 'https://swudb.com/images/cards/IC27/001.png';

    // With the random part fixed at a half, each pause before a retry is 1 s + 0.5 × 2 s.
    const retryPauseMs = 2000;

    let httpClient: FakeHttpClient;
    let scheduler: TestScheduler;
    let http: SourceHttp;

    beforeEach(function() {
        httpClient = new FakeHttpClient();
        scheduler = new TestScheduler();
        http = new SourceHttp(httpClient, scheduler, defaultSourceHttpSettings, () => 0.5);
    });

    it('returns the whole answer with the headers the tool uses, and sends the tool\'s User-Agent', async function() {
        httpClient.setResponse(url, { rawBody: 'png bytes', headers: { 'Content-Type': 'image/png', ETag: '"abc"', 'Last-Modified': 'Sat, 05 Dec 2026 10:00:00 GMT' } });

        const response = await http.getAsync(url, { ifNoneMatch: '"old"', accept: 'image/*' });

        expect(response).toEqual({
            url,
            status: 200,
            etag: '"abc"',
            lastModified: 'Sat, 05 Dec 2026 10:00:00 GMT',
            contentType: 'image/png',
            body: Buffer.from('png bytes'),
        });
        expect(httpClient.requests[0].headers).toEqual({ 'User-Agent': defaultSourceHttpSettings.userAgent, Accept: 'image/*', 'If-None-Match': '"old"' });
        expect(scheduler.pendingTaskCount).toBe(0);
    });

    it('posts JSON', async function() {
        await http.postJsonAsync('https://swudb.com/api/card/getSetInfo', { expansionAbbreviation: 'IC27', fullSet: false });

        expect(httpClient.requests[0]).toEqual({
            url: 'https://swudb.com/api/card/getSetInfo',
            method: 'POST',
            headers: { 'User-Agent': defaultSourceHttpSettings.userAgent, 'Content-Type': 'application/json', Accept: 'application/json' },
            body: '{"expansionAbbreviation":"IC27","fullSet":false}',
        });
    });

    it('returns a 4xx answer at once, without retrying', async function() {
        httpClient.setResponse(url, { status: 403, rawBody: 'Forbidden' });

        expect((await http.getAsync(url)).status).toBe(403);
        expect(httpClient.requests.length).toBe(1);
    });

    it('retries a 5xx answer after a pause of the base delay plus the random part', async function() {
        httpClient.setResponse(url, { status: 503 }, { status: 502 }, { rawBody: 'third time lucky' });
        const responsePromise = http.getAsync(url);
        await scheduler.settlePendingWorkAsync();

        await scheduler.advanceToDeadlineAsync(retryPauseMs, {
            justBefore: () => expect(httpClient.requests.length).toBe(1),
            atDeadline: () => expect(httpClient.requests.length).toBe(2),
        });
        await scheduler.advanceAsync(retryPauseMs);

        expect((await responsePromise).body.toString()).toBe('third time lucky');
        expect(httpClient.requests.length).toBe(3);
    });

    it('gives up after three attempts with the last failure', async function() {
        httpClient.setResponse(url, { status: 500 }, { status: 500 }, { status: 503 });
        const responsePromise = http.getAsync(url);
        await scheduler.settlePendingWorkAsync();

        // The expectation is attached first: the request rejects while the clock advances.
        const failure = expectAsync(responsePromise).toBeRejectedWith(jasmine.objectContaining({
            constructor: SourceRequestError,
            message: `${url} failed after 3 attempt(s): HTTP 503`,
            attempts: 3,
            lastStatus: 503,
        }));
        await scheduler.advanceAsync(2 * retryPauseMs);

        await failure;
        expect(httpClient.requests.length).toBe(3);
    });

    it('retries a network failure', async function() {
        httpClient.setResponse(url, { networkError: true }, { networkError: true }, { networkError: true });
        const responsePromise = http.getAsync(url);
        await scheduler.settlePendingWorkAsync();

        const failure = expectAsync(responsePromise).toBeRejectedWithError(SourceRequestError, `${url} failed after 3 attempt(s): fetch failed`);
        await scheduler.advanceAsync(2 * retryPauseMs);

        await failure;
    });

    it('abandons an attempt with no complete answer after ten seconds and tries again', async function() {
        httpClient.setResponse(url, { hang: true }, { rawBody: 'answered' });
        const responsePromise = http.getAsync(url);
        await scheduler.settlePendingWorkAsync();

        await scheduler.advanceToDeadlineAsync(defaultSourceHttpSettings.timeoutMs + retryPauseMs, {
            justBefore: () => expect(httpClient.requests.length).toBe(1),
            atDeadline: () => expect(httpClient.requests.length).toBe(2),
        });

        expect((await responsePromise).body.toString()).toBe('answered');
    });

    it('reports a timeout on the last attempt', async function() {
        httpClient.setResponse(url, { hang: true });
        const responsePromise = http.getAsync(url);
        await scheduler.settlePendingWorkAsync();

        const failure = expectAsync(responsePromise).toBeRejectedWithError(SourceRequestError, `${url} failed after 3 attempt(s): no complete answer within 10 s`);
        await scheduler.advanceAsync(3 * defaultSourceHttpSettings.timeoutMs + 2 * retryPauseMs);

        await failure;
        expect(scheduler.pendingTaskCount).toBe(0);
    });
});
