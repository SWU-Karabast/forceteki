import type { ISummaryColumn } from '../../../../../server/scripts/cardImages/stages/LocaleSummary';
import { formatLocaleSummary, LocaleCounts } from '../../../../../server/scripts/cardImages/stages/LocaleSummary';

describe('LocaleSummary', function() {
    enum Result {
        Done = 'done',
        Redone = 'redone',
        Failed = 'failed',
    }

    const columns: ISummaryColumn<Result>[] = [
        { label: 'done', results: [Result.Done, Result.Redone], alwaysShown: true },
        { label: 'failed', results: [Result.Failed], alwaysShown: false },
    ];

    function counts(...results: [string, Result][]): LocaleCounts<Result> {
        const tally = new LocaleCounts<Result>();
        results.forEach(([locale, result]) => tally.add(locale, result));
        return tally;
    }

    it('prints a row per locale and a total row, with a column counting several results together', function() {
        const lines = formatLocaleSummary(['en', 'fr'], columns, counts(['en', Result.Done], ['en', Result.Redone], ['fr', Result.Failed]));

        expect(lines).toEqual([
            'locale  done  failed  total',
            '------  ----  ------  -----',
            'en         2       0      2',
            'fr         0       1      1',
            '------  ----  ------  -----',
            'TOTAL      2       1      3',
        ]);
    });

    it('leaves out a column that is only shown when one of its results happened', function() {
        const lines = formatLocaleSummary(['en'], columns, counts(['en', Result.Done]));

        expect(lines[0]).toBe('locale  done  total');
    });

    it('gives a locale with no results a row of zeroes', function() {
        const lines = formatLocaleSummary(['en', 'de'], columns, counts(['en', Result.Done]));

        expect(lines[3]).toBe('de         0      0');
    });
});
