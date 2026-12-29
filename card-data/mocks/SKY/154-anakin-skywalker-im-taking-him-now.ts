import { defineMock } from '../../defineCard';

export default defineMock({
    title: 'Anakin Skywalker',
    subtitle: 'I\'m Taking Him Now!',
    type: 'unit',
    unique: true,
    cost: 6,
    power: 7,
    hp: 5,
    arena: 'ground',
    aspects: ['aggression', 'aggression', 'heroism'],
    traits: ['force', 'jedi', 'republic'],
    keywords: ['overwhelm'],
    text: 'Overwhelm\nWhen Played: Choose one: Either deal 5 damage to an enemy unit or deal 2 damage to each enemy unit.',
    printing: { set: 'SKY', number: 154 },
});
