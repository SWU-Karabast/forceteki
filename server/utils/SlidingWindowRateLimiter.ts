import { Contract } from '../game/core/utils/Contract';
import type { IScheduler } from './IScheduler';

export interface ISlidingWindowOptions {

    /**
     * Counts periods rather than events: at most one event per key in each period of this many ms, measured from the
     * clock's zero (so an hour's period is a clock hour, UTC), and dated to the period's start. A limit then caps how
     * many periods within the window a key can have had an event in, the current period included, and a period
     * leaves the window a whole window after it began. Without this, every event counts, at the time it happened.
     */
    periodMs?: number;
}

/**
 * Caps how often something may happen, per key: at most `limit` events within any `windowMs`. An event stops counting
 * `windowMs` after it happened, so the window slides rather than resetting at fixed times.
 *
 * Checking and recording are separate calls, so a caller can refuse before doing anything else and record only once
 * the event has actually happened: a refused or failed attempt then uses up nothing.
 *
 * The counts are kept in memory, so they start empty whenever the process starts. A key's events are dropped once they
 * leave the window, as calls come in, which keeps memory bounded without a timer of its own.
 */
export class SlidingWindowRateLimiter {
    /** For each key, the times of its events still inside the window, oldest first. */
    private readonly eventTimes = new Map<string, number[]>();
    private lastSweepTime: number;
    private readonly periodMs?: number;

    public constructor(
        private readonly windowMs: number,
        private readonly clock: Pick<IScheduler, 'now'>,
        options: ISlidingWindowOptions = {}
    ) {
        Contract.assertTrue(
            options.periodMs === undefined || (Number.isInteger(options.periodMs) && options.periodMs > 0),
            `A rate limit's period must be a whole number of milliseconds, at least 1, got ${options.periodMs}`
        );

        this.periodMs = options.periodMs;
        this.lastSweepTime = clock.now();
    }

    /**
     * How many keys the limiter is holding events for. A key whose events have all left the window is dropped when it is
     * next checked or recorded, or otherwise by the next sweep, which comes at most one window later.
     */
    public get trackedKeyCount(): number {
        this.sweepIfDue(this.clock.now());
        return this.eventTimes.size;
    }

    /**
     * How long until `key` may have another event under `limit`, in ms: 0 if it may now. Otherwise it is the time until
     * enough of its events leave the window to bring it below `limit`, which also covers a key whose limit has dropped
     * below the events it already has.
     */
    public msUntilAllowed(key: string, limit: number): number {
        Contract.assertTrue(Number.isInteger(limit) && limit > 0, `A rate limit must be a whole number of events, at least 1, got ${limit}`);

        const now = this.clock.now();
        const times = this.timesInWindow(key, now);
        if (times.length < limit) {
            return 0;
        }

        return times[times.length - limit] + this.windowMs - now;
    }

    /**
     * Records an event for `key` at the current time, or, with a {@link ISlidingWindowOptions.periodMs}, at the start of
     * the current period unless `key` already has an event in it. Check {@link msUntilAllowed} first: this does not refuse.
     */
    public record(key: string): void {
        const now = this.clock.now();
        const eventTime = this.periodMs === undefined ? now : now - (now % this.periodMs);

        // the newest event is the only one that can be in the current period; checked first because a caller counting
        // periods may record on every call
        const recorded = this.eventTimes.get(key);
        if (this.periodMs !== undefined && recorded?.[recorded.length - 1] === eventTime) {
            return;
        }

        const times = this.timesInWindow(key, now);
        times.push(eventTime);
        this.eventTimes.set(key, times);
    }

    /** `key`'s events still inside the window, oldest first, dropping any that have left it. */
    private timesInWindow(key: string, now: number): number[] {
        this.sweepIfDue(now);

        const times = this.eventTimes.get(key);
        if (!times) {
            return [];
        }

        const inWindow = times.filter((time) => this.isInWindow(time, now));
        if (inWindow.length === 0) {
            this.eventTimes.delete(key);
        } else if (inWindow.length < times.length) {
            this.eventTimes.set(key, inWindow);
        }
        return inWindow;
    }

    /** At most once a window, drops every key whose events have all left it. */
    private sweepIfDue(now: number): void {
        if (now - this.lastSweepTime < this.windowMs) {
            return;
        }

        this.lastSweepTime = now;
        for (const [key, times] of this.eventTimes) {
            if (!times.some((time) => this.isInWindow(time, now))) {
                this.eventTimes.delete(key);
            }
        }
    }

    private isInWindow(eventTime: number, now: number): boolean {
        return now - eventTime < this.windowMs;
    }
}
