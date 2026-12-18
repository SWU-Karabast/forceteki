import { defineMock } from '../../defineCard';

export default defineMock({
    title: 'Leia Organa',
    subtitle: 'Strong in the Force',
    type: 'unit',
    unique: true,
    cost: 5,
    power: 3,
    hp: 3,
    arena: 'ground',
    aspects: ['cunning', 'heroism'],
    traits: ['force'],
    text: 'When Played: You may inherit Force (purge another Force card from your discard pile). If you do, return a non-leader unit to its owner\'s hand.',
    printing: { set: 'SKY', number: 215 },
});
