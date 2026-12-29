import { defineMock } from '../../defineCard';

export default defineMock({
    title: 'General Hux',
    subtitle: 'Malicious Compliance',
    type: 'unit',
    unique: true,
    cost: 4,
    power: 4,
    hp: 5,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['first order', 'official'],
    text: 'While you control a First Order leader, this unit gets +0/+2 and gains Overwhelm.\nWhile an opponent controls a ground unit, this unit can\'t attack bases.',
    printing: { set: 'SKY', number: 98 },
});
