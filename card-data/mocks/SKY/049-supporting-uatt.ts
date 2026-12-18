import { defineMock } from '../../defineCard';

export default defineMock({
    title: 'Supporting UA-TT',
    type: 'unit',
    unique: false,
    cost: 5,
    power: 4,
    hp: 7,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['first order', 'vehicle', 'walker'],
    text: 'When Played: Heal up to 5 damage from among friendly units.',
    printing: { set: 'SKY', number: 49 },
});
