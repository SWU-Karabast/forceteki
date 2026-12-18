import { defineMock } from '../../defineCard';

export default defineMock({
    title: 'Mace Windu',
    subtitle: 'Double Whammy',
    type: 'unit',
    unique: true,
    cost: 7,
    power: 4,
    hp: 8,
    arena: 'ground',
    aspects: ['aggression', 'heroism'],
    traits: ['force', 'jedi', 'republic'],
    keywords: ['overwhelm'],
    text: 'Overwhelm (When attacking an enemy unit, deal excess damage to the opponent\'s base.)\nOn Attack: If this unit is attacking a unit, double his power for this attack.',
    printing: { set: 'SKY', number: 165 },
});
