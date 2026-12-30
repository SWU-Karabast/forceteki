import { defineMock } from '../../defineCard';

export default defineMock({
    title: 'Shu Mai',
    subtitle: 'Commerce Guild Presidente',
    type: 'unit',
    unique: true,
    cost: 2,
    power: 2,
    hp: 4,
    arena: 'ground',
    aspects: ['cunning', 'villainy'],
    traits: ['separatist', 'official'],
    text: 'On Attack: You may inherit Separatist any number of times. For each card inherited this way, ready a resource.',
    printing: { set: 'SKY', number: 194 },
});
