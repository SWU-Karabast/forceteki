import { z } from 'zod';
import { describeZodIssues } from '../../../server/utils/ZodIssues';

describe('describeZodIssues', function() {
    it('names each issue\'s path and message on one line', function() {
        const parsed = z.object({ cards: z.array(z.object({ number: z.number() })), name: z.string() })
            .safeParse({ cards: [{ number: 1 }, { number: 'two' }], name: 3 });

        expect(describeZodIssues(parsed.error.issues)).toBe('cards.1.number: Invalid input: expected number, received string; name: Invalid input: expected string, received number');
    });

    it('leaves out the path of an issue with the whole value', function() {
        expect(describeZodIssues([{ path: [], message: 'Invalid input: expected array, received object' }])).toBe('Invalid input: expected array, received object');
    });

    it('lists the first few issues and counts the rest', function() {
        const issues = Array.from({ length: 4 }, (_, index) => ({ path: [index], message: 'bad' }));

        expect(describeZodIssues(issues, 2)).toBe('0: bad; 1: bad (and 2 more)');
    });
});
