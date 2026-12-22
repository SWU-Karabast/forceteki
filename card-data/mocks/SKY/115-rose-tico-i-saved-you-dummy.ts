import { defineMock } from '../../defineCard';

export default defineMock({
    title: 'Rose Tico',
    subtitle: 'I Saved You, Dummy',
    type: 'unit',
    unique: true,
    cost: 5,
    power: 4,
    hp: 6,
    arena: 'ground',
    aspects: ['command', 'heroism'],
    traits: ['resistance'],
    keywords: ['bolster 2'],
    text: 'Bolster 2\nWhen Played/When Defeated: The next event played by each opponent this round loses all abilities.',
    printing: { set: 'SKY', number: 115 },
});
