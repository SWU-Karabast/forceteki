/**
 * The per-locale tables check-exists and upload print, with the Python script's content: a row per
 * locale and a total row, a column per kind of result, and the columns for rarer results shown only
 * when one of them happened.
 */

/** A column: a label, and the results it counts. */
export interface ISummaryColumn<TResult> {
    label: string;
    results: readonly TResult[];

    /** Shown even when every count is zero. */
    alwaysShown: boolean;
}

/** Counts of results per locale. */
export class LocaleCounts<TResult> {
    private readonly counts = new Map<string, Map<TResult, number>>();

    public add(locale: string, result: TResult): void {
        const row = this.counts.get(locale) ?? new Map<TResult, number>();
        row.set(result, (row.get(result) ?? 0) + 1);
        this.counts.set(locale, row);
    }

    public count(locale: string, results: readonly TResult[]): number {
        const row = this.counts.get(locale);
        return results.reduce((sum, result) => sum + (row?.get(result) ?? 0), 0);
    }
}

/** The table's lines: a header, a rule, a row per locale, a rule and the total row. */
export function formatLocaleSummary<TResult>(locales: readonly string[], columns: readonly ISummaryColumn<TResult>[], counts: LocaleCounts<TResult>): string[] {
    const visible = columns.filter((column) => column.alwaysShown || locales.some((locale) => counts.count(locale, column.results) > 0));

    const rows: string[][] = [['locale', ...visible.map((column) => column.label), 'total']];
    const totals = visible.map(() => 0);
    for (const locale of locales) {
        const cells = visible.map((column, index) => {
            const count = counts.count(locale, column.results);
            totals[index] += count;
            return count;
        });
        rows.push([locale, ...cells.map(String), String(sum(cells))]);
    }
    rows.push(['TOTAL', ...totals.map(String), String(sum(totals))]);

    const widths = rows[0].map((_, index) => Math.max(...rows.map((row) => row[index].length)));
    const format = (row: string[]): string => row.map((cell, index) => (index === 0 ? cell.padEnd(widths[index]) : cell.padStart(widths[index]))).join('  ');
    const rule = widths.map((width) => '-'.repeat(width)).join('  ');

    return [format(rows[0]), rule, ...rows.slice(1, -1).map(format), rule, format(rows[rows.length - 1])];
}

function sum(values: readonly number[]): number {
    return values.reduce((total, value) => total + value, 0);
}
