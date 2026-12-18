import type { IMockCard } from '../../../../card-data/defineCard';
import { buildMockCard, checkMock, checkMockReprints, mockCardPath } from '../../../../scripts/cardData/mocks';

describe('Card data mocks', function() {
    const osha: IMockCard = {
        title: 'Osha',
        subtitle: 'Reluctant Detective',
        type: 'unit',
        unique: true,
        cost: 4,
        power: 4,
        hp: 3,
        arena: 'ground',
        aspects: ['heroism'],
        traits: ['force'],
        keywords: ['ambush'],
        text: 'Ambush\nWhen Attack or Defense Ends: You may purge a card from a discard pile.',
        printing: { set: 'SKY', number: 257 },
    };

    it('is named after its printing and title', function() {
        expect(mockCardPath(osha)).toBe('SKY/257-osha-reluctant-detective.ts');
        expect(checkMock(osha, 'SKY/257-osha-reluctant-detective.ts')).toEqual([]);
        expect(checkMock(osha, 'SKY/256-osha.ts')).toEqual(['should be named SKY/257-osha-reluctant-detective.ts, after its printing and title']);
    });

    it('gets its id and internal name from its title and subtitle, and its one printing as its set code', function() {
        const card = buildMockCard(osha);

        expect(card.internalName).toBe('osha#reluctant-detective');
        expect(card.id).toBe('osha#reluctant-detective-id');
        expect(card.setId).toEqual({ set: 'SKY', number: 257 });
        expect(card.setCodes).toEqual([{ set: 'SKY', number: 257 }]);
        expect(card.types).toEqual(['unit']);
    });

    it('without text, has its keywords and a placeholder for its other abilities as text', function() {
        const card = buildMockCard({ ...osha, text: undefined, keywords: ['raid 2', 'sentinel'], hasNonKeywordAbility: true });

        expect(card.text).toBe('Raid 2\nSentinel\nmock ability text');
        expect(card.keywords).toEqual(['raid', 'sentinel']);
    });

    it('as a leader without a deployed side\'s text, has the placeholder there instead', function() {
        const card = buildMockCard({ ...osha, type: 'leader', text: 'Action: Draw a card.', keywords: undefined, hasNonKeywordAbility: true });

        expect(card.text).toBe('Action: Draw a card.');
        expect(card.deployBox).toBe('mock ability text');
    });

    it('reports unknown and malformed fields', function() {
        const problems = checkMock({ ...osha, colour: 'red', keywords: ['Raid 2'], unique: undefined }, 'SKY/257-osha-reluctant-detective.ts');

        expect(problems).toContain('has an unknown field colour');
        expect(problems).toContain('has no unique');
        expect(problems.some((problem) => problem.startsWith('has a keywords that is not a list of keywords'))).toBeTrue();
    });

    it('reports a trait or keyword the engine does not know', function() {
        const problems = checkMock({ ...osha, traits: ['forse'], keywords: ['ambsh'] }, 'SKY/257-osha-reluctant-detective.ts');

        expect(problems.some((problem) => problem.startsWith('has a traits that is not a list of traits'))).toBeTrue();
        expect(problems.some((problem) => problem.startsWith('has a keywords that is not a list of keywords'))).toBeTrue();
    });

    it('reports a field its type does not have, and one its type needs', function() {
        expect(checkMock({ ...osha, type: 'event', power: 4, hp: 3, arena: 'ground' }, 'SKY/257-osha-reluctant-detective.ts')).toEqual([
            'has a power, which a card of type event does not have',
            'has a hp, which a card of type event does not have',
            'has a arena, which a card of type event does not have',
        ]);
        expect(checkMock({ ...osha, hp: undefined }, 'SKY/257-osha-reluctant-detective.ts')).toEqual(['has no hp, which a card of type unit needs']);
        expect(checkMock({ ...osha, type: 'upgrade', arena: undefined, power: undefined, hp: undefined }, 'SKY/257-osha-reluctant-detective.ts'))
            .toEqual(['has no upgradePower, which a card of type upgrade needs', 'has no upgradeHp, which a card of type upgrade needs']);
    });

    it('reports a malformed mock reprint', function() {
        expect(checkMockReprints([{ internalName: 'wampa', printing: { set: 'sky', number: 1 } }]))
            .toEqual(['reprint 1 has a printing that is not a printing in a set the server knows: { set: \'SOR\', number: 5 }: {"set":"sky","number":1}']);
    });
});
