import { SlidingWindowRateLimiter } from '../../../server/utils/SlidingWindowRateLimiter';
import { TestScheduler } from '../../helpers/server/TestScheduler';

describe('SlidingWindowRateLimiter', function () {
    const windowMs = 1_000;
    let clock: TestScheduler;
    let limiter: SlidingWindowRateLimiter;

    beforeEach(function () {
        clock = new TestScheduler();
        limiter = new SlidingWindowRateLimiter(windowMs, clock);
    });

    afterEach(function () {
        clock.assertNoCapturedErrors();
        expect(clock.pendingTaskCount).withContext('the limiter keeps no timer of its own')
            .toBe(0);
    });

    it('allows events up to the limit within the window, then says how long until the next is allowed', function () {
        limiter.record('key');
        limiter.record('key');
        expect(limiter.msUntilAllowed('key', 3)).toBe(0);

        limiter.record('key');
        expect(limiter.msUntilAllowed('key', 3)).toBe(windowMs);
    });

    it('stops counting an event exactly one window after it happened', async function () {
        limiter.record('key');

        await clock.advanceToDeadlineAsync(windowMs, {
            justBefore: () => expect(limiter.msUntilAllowed('key', 1)).toBe(1),
            atDeadline: () => expect(limiter.msUntilAllowed('key', 1)).toBe(0),
        });
    });

    it('slides: each event leaves the window on its own schedule, not with the others at a fixed time', async function () {
        limiter.record('key');
        await clock.advanceAsync(300);
        limiter.record('key');
        await clock.advanceAsync(300);
        limiter.record('key');

        // under a limit of 3, the first event leaving (at 1000) is enough; under 2, the second must leave too (at 1300)
        expect(limiter.msUntilAllowed('key', 3)).toBe(400);
        expect(limiter.msUntilAllowed('key', 2)).toBe(700);

        await clock.advanceAsync(400);
        expect(limiter.msUntilAllowed('key', 3)).toBe(0);
        expect(limiter.msUntilAllowed('key', 2)).toBe(300);
    });

    it('counts each key apart', function () {
        limiter.record('first');

        expect(limiter.msUntilAllowed('first', 1)).toBe(windowMs);
        expect(limiter.msUntilAllowed('second', 1)).toBe(0);
    });

    it('does not count checking whether an event is allowed', function () {
        for (let check = 0; check < 5; check++) {
            expect(limiter.msUntilAllowed('key', 1)).toBe(0);
        }
    });

    it('forgets a key that is never checked again within a window of its events leaving', async function () {
        limiter.record('early');
        await clock.advanceAsync(windowMs / 2);
        limiter.record('late');
        expect(limiter.trackedKeyCount).toBe(2);

        // a sweep: the early event has left the window, the late one has not
        await clock.advanceAsync(windowMs / 2);
        expect(limiter.trackedKeyCount).toBe(1);

        // the next sweep, after the late event left
        await clock.advanceAsync(windowMs);
        expect(limiter.trackedKeyCount).toBe(0);
    });

    it('refuses a limit that is not a whole number of events, at least 1', function () {
        expect(() => limiter.msUntilAllowed('key', 0)).toThrowError(/at least 1/);
        expect(() => limiter.msUntilAllowed('key', 1.5)).toThrowError(/at least 1/);
    });

    describe('counting periods rather than events', function () {
        // the test clock starts at the start of a period, which these specs call 0
        const periodMs = 100;
        let periods: SlidingWindowRateLimiter;

        beforeEach(function () {
            periods = new SlidingWindowRateLimiter(windowMs, clock, { periodMs });
        });

        it('counts a period once, however many events happen in it', async function () {
            await clock.advanceAsync(10);
            periods.record('key');
            await clock.advanceAsync(50);
            periods.record('key');
            periods.record('key');

            expect(periods.msUntilAllowed('key', 2)).toBe(0);
            expect(periods.msUntilAllowed('key', 1)).toBe(windowMs - 60);
        });

        it('dates an event to the start of its period, which leaves the window a whole window after it began', async function () {
            await clock.advanceAsync(40);
            periods.record('key');

            await clock.advanceToDeadlineAsync(windowMs - 40, {
                justBefore: () => expect(periods.msUntilAllowed('key', 1)).toBe(1),
                atDeadline: () => expect(periods.msUntilAllowed('key', 1)).toBe(0),
            });
        });

        it('counts each period an event happened in, the current one included, whether or not they are in a row', async function () {
            periods.record('key');
            await clock.advanceAsync(150);
            periods.record('key');
            await clock.advanceAsync(200);
            periods.record('key');

            // periods 0, 100 and 300 (none in 200); under a limit of 3, allowed again once period 0 leaves, at 1000
            expect(periods.msUntilAllowed('key', 4)).toBe(0);
            expect(periods.msUntilAllowed('key', 3)).toBe(650);
        });

        it('refuses a period that is not a whole number of milliseconds, at least 1', function () {
            expect(() => new SlidingWindowRateLimiter(windowMs, clock, { periodMs: 0 })).toThrowError(/at least 1/);
            expect(() => new SlidingWindowRateLimiter(windowMs, clock, { periodMs: 2.5 })).toThrowError(/at least 1/);
        });
    });
});
