/**
 * Calls `work` for every item, with at most `limit` calls in flight, and returns the results in the
 * items' order. Like the Python script's thread pool: after the first failure no new items start,
 * the calls already in flight finish, and then the first failure is thrown.
 */
export async function mapWithConcurrencyAsync<TItem, TResult>(
    items: readonly TItem[],
    limit: number,
    work: (item: TItem, index: number) => Promise<TResult>
): Promise<TResult[]> {
    if (!Number.isInteger(limit) || limit < 1) {
        throw new Error(`Concurrency limit must be a positive integer, got ${limit}`);
    }

    const results = new Array<TResult>(items.length);
    const progress = { nextIndex: 0, failed: false, firstError: undefined as unknown };

    const runWorkerAsync = async (): Promise<void> => {
        while (!progress.failed && progress.nextIndex < items.length) {
            const index = progress.nextIndex++;
            try {
                results[index] = await work(items[index], index);
            } catch (error) {
                if (!progress.failed) {
                    progress.failed = true;
                    progress.firstError = error;
                }
            }
        }
    };

    await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => runWorkerAsync()));

    if (progress.failed) {
        throw progress.firstError;
    }

    return results;
}
