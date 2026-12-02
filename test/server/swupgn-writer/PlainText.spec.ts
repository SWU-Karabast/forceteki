import { Aspect, Conjunction, KeywordName, Trait } from '../../../server/game/core/Constants';
import { plainText } from '../../../server/game/core/swupgn/plainText';
import { TextHelper } from '../../../server/game/core/utils/TextHelper';

/**
 * Outside a test build the platform writes icon tokens into ability text (`{resource:2}`, `:villainy:`), and the
 * writer copies that text into blocks. `plainText` turns each token into the words a test build writes in its place,
 * so a production file reads as these specs see it.
 */
describe('SWU-PGN plain text', function() {
    integration(function() {
        /** What `make` gives in a production build, and what it gives in a test build. */
        function bothBuilds(make: () => string): { production: string; test: string } {
            const env = process.env.NODE_ENV;
            process.env.NODE_ENV = 'production';
            let production: string;
            try {
                production = make();
            } finally {
                process.env.NODE_ENV = env;
            }
            return { production, test: make() };
        }

        const cases: [string, () => string][] = [
            ['a resource amount', () => `You may pay ${TextHelper.resource(2)}`],
            ['one resource', () => `Pay ${TextHelper.resource(1)}`],
            ['a printed cost with aspects', () => `Play it for ${TextHelper.resourceCost(5, [Aspect.Cunning, Aspect.Villainy])}`],
            ['a numbered keyword', () => `Gain ${TextHelper.keyword({ keyword: KeywordName.Restore, amount: 2 })}`],
            ['a keyword', () => `It gains ${TextHelper.keyword(KeywordName.Ambush)}`],
            ['an aspect', () => `Ready a ${TextHelper.aspect(Aspect.Villainy)} unit`],
            ['a trait of two words', () => `Ready another ${TextHelper.trait(Trait.BountyHunter)} unit`],
            ['a list of aspects', () => `A ${TextHelper.aspectList([Aspect.Command, Aspect.Cunning, Aspect.Villainy], Conjunction.Or)} card`]
        ];

        for (const [what, make] of cases) {
            it(`writes ${what} as a test build does`, function () {
                const { production, test } = bothBuilds(make);
                expect(production).not.toEqual(test);
                expect(plainText(production)).toEqual(test);
            });
        }

        it('leaves text with no token as it is', function () {
            expect(plainText('Reveal the top card of your deck')).toBe('Reveal the top card of your deck');
            expect(plainText('Choose one: deal 2 damage')).toBe('Choose one: deal 2 damage');
            expect(plainText('at 10:30:00')).toBe('at 10:30:00');
        });
    });
});
