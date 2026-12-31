import { defineMock } from '../../defineCard';

export default defineMock({
    title: 'Trudgen',
    subtitle: 'Trophy Collector',
    type: 'unit',
    unique: true,
    cost: 3,
    power: 3,
    hp: 4,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['first order'],
    text: 'When an enemy unit is defeated: Give an Experience token to a friendly unit.',
    printing: { set: 'SKY', number: 97 },
});
