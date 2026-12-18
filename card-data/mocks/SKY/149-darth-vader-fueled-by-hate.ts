import { defineMock } from '../../defineCard';

export default defineMock({
    title: 'Darth Vader',
    subtitle: 'Fueled by Hate',
    type: 'unit',
    unique: true,
    cost: 6,
    power: 4,
    hp: 8,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['force', 'sith'],
    text: 'This unit gets +2/+0 for each card named Anakin Skywalker in your discard pile.\nWhile this unit has 10 or more power, he gains Saboteur.',
    printing: { set: 'SKY', number: 149 },
});
