import { defineMock } from '../../defineCard';

export default defineMock({
    title: 'Admiral Ozzel',
    subtitle: 'In the Hot Seat',
    type: 'unit',
    unique: true,
    cost: 3,
    power: 4,
    hp: 3,
    arena: 'ground',
    aspects: ['cunning', 'villainy'],
    traits: ['imperial', 'official'],
    keywords: ['bolster 1'],
    text: 'Bolster 1 (When a friendly unit enters play, you may defeat this unit to give 1 Experience token to that unit.)\nWhen Defeated: Exhaust an enemy unit.',
    printing: { set: 'SKY', number: 195 },
});
