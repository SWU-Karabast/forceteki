import { mapWithConcurrencyAsync } from '../../../../../server/scripts/cardImages/util/Concurrency';

describe('Running work with a concurrency limit', function() {
    /** Work whose calls each wait until the spec resolves or rejects them. */
    function controllableWork() {
        const calls: { item: number; resolve: (value: string) => void; reject: (error: Error) => void }[] = [];
        const work = (item: number) => new Promise<string>((resolve, reject) => calls.push({ item, resolve, reject }));
        return { calls, work };
    }

    async function settleAsync(): Promise<void> {
        for (let i = 0; i < 5; i++) {
            await Promise.resolve();
        }
    }

    it('returns the results in the items\' order, however the calls finish', async function() {
        const { calls, work } = controllableWork();
        const resultPromise = mapWithConcurrencyAsync([1, 2, 3], 3, work);

        calls[2].resolve('three');
        calls[0].resolve('one');
        calls[1].resolve('two');

        expect(await resultPromise).toEqual(['one', 'two', 'three']);
    });

    it('keeps at most the limit in flight, starting the next item as one finishes', async function() {
        const { calls, work } = controllableWork();
        const resultPromise = mapWithConcurrencyAsync([1, 2, 3, 4, 5], 2, work);

        expect(calls.map((call) => call.item)).toEqual([1, 2]);

        calls[1].resolve('b');
        await settleAsync();
        expect(calls.map((call) => call.item)).toEqual([1, 2, 3]);

        calls[0].resolve('a');
        calls[2].resolve('c');
        await settleAsync();
        calls[3].resolve('d');
        calls[4].resolve('e');

        expect(await resultPromise).toEqual(['a', 'b', 'c', 'd', 'e']);
    });

    it('starts no new items after a failure, lets those in flight finish, then throws the first failure', async function() {
        const { calls, work } = controllableWork();
        const resultPromise = mapWithConcurrencyAsync([1, 2, 3, 4], 2, work);

        calls[0].reject(new Error('first'));
        await settleAsync();
        expect(calls.length).toBe(2);

        let settled = false;
        resultPromise.catch(() => undefined).finally(() => settled = true);
        await settleAsync();
        expect(settled).toBeFalse();

        calls[1].reject(new Error('second'));
        await expectAsync(resultPromise).toBeRejectedWithError('first');
        expect(calls.length).toBe(2);
    });

    it('does nothing for no items', async function() {
        expect(await mapWithConcurrencyAsync([], 4, () => Promise.reject(new Error('never called')))).toEqual([]);
    });

    it('refuses a limit that isn\'t a positive whole number', async function() {
        await expectAsync(mapWithConcurrencyAsync([1], 0, () => Promise.resolve(1))).toBeRejectedWithError('Concurrency limit must be a positive integer, got 0');
    });
});
