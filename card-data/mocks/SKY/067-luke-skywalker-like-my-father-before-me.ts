import { defineMock } from '../../defineCard';

export default defineMock({
    title: 'Luke Skywalker',
    subtitle: 'Like My Father Before Me',
    type: 'unit',
    unique: true,
    cost: 8,
    power: 6,
    hp: 7,
    arena: 'ground',
    aspects: ['vigilance', 'heroism'],
    traits: ['force', 'jedi', 'rebel'],
    keywords: ['restore 5'],
    text: 'Restore 5\nWhen Played: You may inherit Jedi. If you do, defeat a non-leader unit.',
    printing: { set: 'SKY', number: 67 },
});
