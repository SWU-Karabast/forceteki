// The note on a PR that removes mocks: each difference that affects play between a removed mock and the official card
// that replaces it, which the PR accepts, so reviewers see them before the diff. A difference the PR keeps the mock's
// value of is a patch in the diff instead, so it is not in the note. `fetch-cards` prints the note, and
// `check-mock-changes` checks that the PR description has it (checkMockChanges.ts).

import type { IMockCard } from '../../card-data/defineCard';
import type { CardDataFile } from './cardDataFile';
import { findCardOfMock, findPlayDifferences } from './compareCards';
import { buildMockCard } from './mocks';

export const noteHeading = '### Accepted card data changes';

/**
 * The note's lines for these removed mocks, given the official cards (no mocks or tokens): each difference from its
 * official card, or, for a mock with no official card, that it was removed. Mock by mock, in alphabetical order.
 */
export function describeMockChanges(removedMocks: IMockCard[], officialCards: CardDataFile[]): string[] {
    const mockCards = removedMocks.map(buildMockCard).sort((a, b) => a.internalName.localeCompare(b.internalName));

    return mockCards.flatMap((mockCard) => {
        const match = findCardOfMock(mockCard, officialCards);
        if (match == null) {
            return [`${mockCard.internalName}: removed, with no official card`];
        }
        return findPlayDifferences(mockCard, match.card)
            .map((difference) => `${mockCard.internalName} ${difference.field}: ${difference.mock} → ${difference.official}`);
    });
}

/** The note, as it goes in the PR description; empty if it has no lines. */
export function renderNote(lines: string[]): string {
    return lines.length === 0 ? '' : [noteHeading, ...lines.map((line) => `- ${line}`)].join('\n');
}

/** A line as it is compared: its spacing and arrow as people may type them. */
function normalizeLine(line: string): string {
    return line.replace(/->/g, '→').replace(/\s+/g, ' ')
        .trim();
}

/**
 * The lines of a PR description that a reader sees: not those in an HTML comment or a fenced code block, which GitHub
 * hides or shows as code. An unclosed comment or fence hides the rest, as on GitHub.
 */
function visibleLines(description: string): string[] {
    const withoutComments = description.replace(/\r\n?/g, '\n').replace(/<!--[\s\S]*?(?:-->|$)/g, '');
    const lines: string[] = [];
    let fence: string | null = null;

    for (const line of withoutComments.split('\n')) {
        const marker = (/^ {0,3}(`{3,}|~{3,})(.*)$/).exec(line);
        if (fence == null) {
            if (marker == null) {
                lines.push(line);
            } else {
                fence = marker[1];
            }
        } else if (marker != null && marker[1][0] === fence[0] && marker[1].length >= fence.length && marker[2].trim() === '') {
            fence = null;
        }
    }
    return lines;
}

/**
 * The note's lines in a PR description, as a reader sees it: the list items after its heading, up to the next
 * heading. Null if the description has no note.
 */
export function readNote(description: string): string[] | null {
    const lines = visibleLines(description);
    const heading = normalizeLine(noteHeading).replace(/^#+ /, '')
        .toLowerCase();
    const start = lines.findIndex((line) => (/^\s*#{1,6}\s/).test(line) && normalizeLine(line).replace(/^#+ /, '')
        .toLowerCase() === heading);
    if (start === -1) {
        return null;
    }

    const items: string[] = [];
    for (const line of lines.slice(start + 1)) {
        if ((/^\s*#{1,6}\s/).test(line)) {
            break;
        }
        const item = (/^\s*[-*]\s+(.*)$/).exec(line);
        if (item != null) {
            items.push(normalizeLine(item[1]));
        }
    }
    return items;
}

export interface INoteCheck {

    /** Lines the description's note lacks. */
    missing: string[];

    /** Lines in the description's note that the PR does not change: left over from an earlier version, mostly. */
    extra: string[];
}

/** How a PR description's note differs from the one the PR needs. Order and spacing do not matter. */
export function checkNote(expectedLines: string[], description: string): INoteCheck {
    const expected = expectedLines.map(normalizeLine);
    const given = readNote(description) ?? [];

    return {
        missing: expected.filter((line) => !given.includes(line)),
        extra: given.filter((line) => !expected.includes(line)),
    };
}
