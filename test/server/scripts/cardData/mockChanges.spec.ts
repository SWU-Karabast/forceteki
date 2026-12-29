import type { IMockCard } from '../../../../card-data/defineCard';
import type { CardDataFile } from '../../../../scripts/cardData/cardDataFile';
import { checkNote, describeMockChanges, describeNoteFailure, NoteFailureFormat, readNote, renderNote } from '../../../../scripts/cardData/mockChanges';
import { buildMockCard } from '../../../../scripts/cardData/mocks';

const osha: IMockCard = {
    title: 'Osha', subtitle: 'Reluctant Detective', type: 'unit', unique: true, cost: 4, power: 4, hp: 3, arena: 'ground',
    traits: ['force'], printing: { set: 'SKY', number: 257 },
};
const wampa: IMockCard = { title: 'Wampa', type: 'unit', unique: false, cost: 4, power: 4, hp: 5, arena: 'ground', printing: { set: 'SKY', number: 10 } };

function officialOf(mock: IMockCard, fields: Partial<CardDataFile> = {}): CardDataFile {
    return { ...buildMockCard(mock), id: '1234567890', ...fields };
}

const oshaNote = '### Accepted card data changes\n- osha#reluctant-detective hp: 3 → 4\n- osha#reluctant-detective traits: force → none';

describe('The note on a PR that removes mocks', function() {
    it('lists each difference between a removed mock and its official card, and each mock removed without one', function() {
        const lines = describeMockChanges([wampa, osha], [officialOf(osha, { hp: 4, traits: [] })]);

        expect(lines).toEqual([
            'osha#reluctant-detective hp: 3 → 4',
            'osha#reluctant-detective traits: force → none',
            'wampa: removed, with no official card',
        ]);
        expect(renderNote(lines.slice(0, 2))).toBe(oshaNote);
        expect(renderNote([])).toBe('');
    });

    it('is read from the description\'s section, up to the next heading, whatever its line endings', function() {
        const description = `Brings in SKY.\r\n\r\n${oshaNote.replace(/\n/g, '\r\n')}\r\n\r\n## Testing\r\n- npm test`;

        expect(readNote(description)).toEqual(['osha#reluctant-detective hp: 3 → 4', 'osha#reluctant-detective traits: force → none']);
        expect(readNote('No note here')).toBeNull();
    });

    it('is not read from where a reader cannot see it: an HTML comment or a code block', function() {
        const lines = ['osha#reluctant-detective hp: 3 → 4', 'osha#reluctant-detective traits: force → none'];

        expect(readNote(`Brings in SKY.\n<!--\n${oshaNote}\n-->`)).toBeNull();
        expect(readNote(`Brings in SKY.\n<!-- ${oshaNote}`)).toBeNull();
        expect(readNote(`Brings in SKY.\n\`\`\`\n${oshaNote}\n\`\`\``)).toBeNull();
        expect(readNote(`${oshaNote.split('\n')[0]}\n~~~\n${lines.map((line) => `- ${line}`).join('\n')}\n~~~\n- ${lines[0]}`)).toEqual([lines[0]]);
        expect(readNote(`<!-- a comment -->\n${oshaNote}`)).toEqual(lines);
    });

    it('passes when the description lists exactly the changes, in any order, with -> for the arrow', function() {
        const lines = ['osha#reluctant-detective hp: 3 → 4', 'osha#reluctant-detective traits: force → none'];
        const reordered = '## Accepted card data changes\n* osha#reluctant-detective traits: force -> none\n-  osha#reluctant-detective  hp: 3 → 4';

        expect(checkNote(lines, oshaNote)).toEqual({ missing: [], extra: [] });
        expect(checkNote(lines, reordered)).toEqual({ missing: [], extra: [] });
        expect(checkNote([], 'No mock removed')).toEqual({ missing: [], extra: [] });
    });

    it('fails for a change the description lacks, and for a line the PR no longer makes', function() {
        const lines = ['osha#reluctant-detective hp: 3 → 5'];

        expect(checkNote(lines, oshaNote)).toEqual({
            missing: ['osha#reluctant-detective hp: 3 → 5'],
            extra: ['osha#reluctant-detective hp: 3 → 4', 'osha#reluctant-detective traits: force → none'],
        });
        expect(checkNote(lines, 'No note here')).toEqual({ missing: lines, extra: [] });
    });

    it('says what is wrong and how to put it right, for a log or as markdown for a run\'s summary', function() {
        const lines = ['osha#reluctant-detective hp: 3 → 5'];
        const check = checkNote(lines, oshaNote);
        const rerun = 'Editing the PR description runs this check again: no push is needed.';
        const patch = 'To keep a mock\'s value instead, patch it in card-data/patches (as fetch-cards does when you keep it), and its line drops out of the note.';
        const note = '### Accepted card data changes\n- osha#reluctant-detective hp: 3 → 5';

        expect(describeNoteFailure(check, lines, NoteFailureFormat.Text)).toBe([
            'The PR description does not list the accepted card data changes as they are:',
            '  missing: osha#reluctant-detective hp: 3 → 5',
            '  not a change this PR makes: osha#reluctant-detective hp: 3 → 4',
            '  not a change this PR makes: osha#reluctant-detective traits: force → none',
            '',
            'Put this section in the PR description, in place of any other:',
            '',
            note,
            '',
            patch,
            '',
            rerun,
        ].join('\n'));
        expect(describeNoteFailure(check, lines, NoteFailureFormat.Markdown)).toBe([
            '### The PR description does not list the accepted card data changes as they are',
            '',
            '- missing: `osha#reluctant-detective hp: 3 → 5`',
            '- not a change this PR makes: `osha#reluctant-detective hp: 3 → 4`',
            '- not a change this PR makes: `osha#reluctant-detective traits: force → none`',
            '',
            'Put this section in the PR description, in place of any other:',
            '',
            '```markdown',
            note,
            '```',
            '',
            patch,
            '',
            rerun,
        ].join('\n'));
        expect(describeNoteFailure(checkNote([], oshaNote), [], NoteFailureFormat.Text)).toBe([
            'The PR description does not list the accepted card data changes as they are:',
            '  not a change this PR makes: osha#reluctant-detective hp: 3 → 4',
            '  not a change this PR makes: osha#reluctant-detective traits: force → none',
            '',
            'Each removed mock agrees with its official card, once patched, so remove the "Accepted card data changes" section.',
            '',
            rerun,
        ].join('\n'));

        // a mock removed with no official card is not a value a patch can keep
        const removed = describeMockChanges([wampa], []);
        expect(describeNoteFailure(checkNote(removed, ''), removed, NoteFailureFormat.Text)).toBe([
            'The PR description does not list the accepted card data changes as they are:',
            '  missing: wampa: removed, with no official card',
            '',
            'Put this section in the PR description, in place of any other:',
            '',
            '### Accepted card data changes\n- wampa: removed, with no official card',
            '',
            rerun,
        ].join('\n'));
    });
});
