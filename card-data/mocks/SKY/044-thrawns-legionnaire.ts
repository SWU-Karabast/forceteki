import { defineMock } from '../../defineCard';

export default defineMock({
    title: 'Thrawn\'s Legionnaire',
    type: 'unit',
    unique: false,
    cost: 2,
    power: 3,
    hp: 2,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['imperial', 'night', 'undead', 'trooper'],
    text: 'When Defeated: You may inherit Trooper (purge another Trooper card from your discard pile). If you do, return this unit from your discard pile to your hand.',
    printing: { set: 'SKY', number: 44 },
});
