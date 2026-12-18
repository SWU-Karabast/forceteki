import { defineMock } from '../../defineCard';

export default defineMock({
    title: 'Luke Skywalker',
    subtitle: 'See You Around, Kid',
    type: 'unit',
    unique: true,
    cost: 3,
    power: 1,
    hp: 3,
    arena: 'ground',
    aspects: ['cunning', 'heroism'],
    traits: ['force', 'jedi'],
    keywords: ['bolster 2'],
    text: 'Bolster 2\nWhen Played: Choose an arena. Exhaust each other unit in that arena.\nWhen the regroup phase starts: Defeat this unit.',
    printing: { set: 'SKY', number: 212 },
});
