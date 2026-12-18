import { defineMock } from '../../defineCard';

export default defineMock({
    title: 'Anakin Skywalker',
    subtitle: 'Small Fry',
    type: 'unit',
    unique: true,
    cost: 2,
    power: 2,
    hp: 3,
    arena: 'ground',
    aspects: ['vigilance', 'heroism'],
    traits: ['force'],
    text: 'When Played: If you control another unique unit, give an Experience token to this unit.',
    printing: { set: 'SKY', number: 58 },
});
