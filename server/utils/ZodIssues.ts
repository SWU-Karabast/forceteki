/** The parts of a zod issue that {@link describeZodIssues} reads. */
export interface IZodIssueSummary {
    path: PropertyKey[];
    message: string;
}

const defaultMaxIssues = 5;

/**
 * Describes zod validation issues on one line for an error message, such as
 * `cards.3.number: Invalid input: expected number, received string`. Only the first few issues are
 * listed, followed by a count of the rest.
 */
export function describeZodIssues(issues: readonly IZodIssueSummary[], maxIssues = defaultMaxIssues): string {
    const described = issues
        .slice(0, maxIssues)
        .map((issue) => (issue.path.length > 0 ? `${issue.path.map(String).join('.')}: ` : '') + issue.message);

    const more = issues.length > maxIssues ? ` (and ${issues.length - maxIssues} more)` : '';
    return described.join('; ') + more;
}
