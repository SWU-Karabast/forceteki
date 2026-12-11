import type { IHttpClient } from '../../../utils/IHttpClient';
import type { IScheduler } from '../../../utils/IScheduler';
import type { ISourceHttpSettings } from '../CardImagesOptions';
import { defaultSourceHttpSettings } from '../CardImagesOptions';

/**
 * Requests to swudb and FFG, with the Python script's retry policy: up to three attempts, a pause
 * of one to three seconds between them, and a ten-second limit on each attempt.
 *
 * A 5xx answer, a network failure or a timeout is retried; any other answer, including a 4xx, is
 * returned at once for the caller to interpret. The limit covers reading the whole body, not just
 * the headers, and both the limit and the pauses run on the injected scheduler, so specs control time.
 */

/** A complete answer: the status, the headers the tool uses, and the whole body. */
export interface ISourceResponse {
    url: string;
    status: number;
    etag?: string;
    lastModified?: string;
    contentType?: string;
    body: Buffer;
}

/** Every attempt failed with a 5xx answer, a network failure or a timeout. */
export class SourceRequestError extends Error {
    public readonly url: string;
    public readonly attempts: number;

    /** The status of the last answer, when the last attempt got one. */
    public readonly lastStatus?: number;

    public constructor(url: string, attempts: number, lastFailure: string, lastStatus?: number) {
        super(`${url} failed after ${attempts} attempt(s): ${lastFailure}`);
        this.name = 'SourceRequestError';
        this.url = url;
        this.attempts = attempts;
        this.lastStatus = lastStatus;
    }
}

const firstServerErrorStatus = 500;

export class SourceHttp {
    private readonly httpClient: IHttpClient;
    private readonly scheduler: IScheduler;
    private readonly settings: ISourceHttpSettings;
    private readonly random: () => number;

    /**
     * @param random Chooses the random part of each pause; specs pass a fixed value.
     */
    public constructor(httpClient: IHttpClient, scheduler: IScheduler, settings: ISourceHttpSettings = defaultSourceHttpSettings, random: () => number = Math.random) {
        this.httpClient = httpClient;
        this.scheduler = scheduler;
        this.settings = settings;
        this.random = random;
    }

    /**
     * A GET. With `ifNoneMatch`, an unchanged resource answers 304 with no body.
     */
    public getAsync(url: string, options: { ifNoneMatch?: string; accept?: string } = {}): Promise<ISourceResponse> {
        const headers: Record<string, string> = { 'User-Agent': this.settings.userAgent };
        if (options.accept) {
            headers.Accept = options.accept;
        }
        if (options.ifNoneMatch) {
            headers['If-None-Match'] = options.ifNoneMatch;
        }

        return this.requestAsync(url, { method: 'GET', headers });
    }

    /** A POST with a JSON body, for swudb's API. */
    public postJsonAsync(url: string, body: unknown): Promise<ISourceResponse> {
        return this.requestAsync(url, {
            method: 'POST',
            headers: { 'User-Agent': this.settings.userAgent, 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify(body),
        });
    }

    private async requestAsync(url: string, init: RequestInit): Promise<ISourceResponse> {
        let lastFailure = '';
        let lastStatus: number | undefined;

        for (let attempt = 1; attempt <= this.settings.attempts; attempt++) {
            const controller = new AbortController();
            const timeout = this.scheduler.setTimeout(() => controller.abort(), this.settings.timeoutMs);
            try {
                const response = await this.httpClient.fetch(url, { ...init, signal: controller.signal });
                const body = Buffer.from(await response.arrayBuffer());
                if (response.status < firstServerErrorStatus) {
                    return {
                        url,
                        status: response.status,
                        etag: response.headers.get('ETag') ?? undefined,
                        lastModified: response.headers.get('Last-Modified') ?? undefined,
                        contentType: response.headers.get('Content-Type') ?? undefined,
                        body,
                    };
                }

                lastStatus = response.status;
                lastFailure = `HTTP ${response.status}`;
            } catch (error) {
                lastStatus = undefined;
                lastFailure = controller.signal.aborted
                    ? `no complete answer within ${this.settings.timeoutMs / 1000} s`
                    : describeNetworkFailure(error);
            } finally {
                timeout.cancel();
            }

            if (attempt < this.settings.attempts) {
                await this.pauseAsync(this.settings.retryBaseDelayMs + this.random() * this.settings.retryJitterMs);
            }
        }

        throw new SourceRequestError(url, this.settings.attempts, lastFailure, lastStatus);
    }

    private pauseAsync(delayMs: number): Promise<void> {
        return new Promise((resolve) => {
            this.scheduler.setTimeout(resolve, delayMs);
        });
    }
}

/** `fetch` reports a network failure as "fetch failed", with the useful part in the error's cause. */
function describeNetworkFailure(error: unknown): string {
    const message = (error as Error)?.message ?? String(error);
    const cause = (error as { cause?: { message?: string; code?: string } })?.cause;
    const causeText = cause?.code ?? cause?.message;
    return causeText ? `${message} (${causeText})` : message;
}
