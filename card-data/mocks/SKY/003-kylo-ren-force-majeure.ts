import { defineMock } from '../../defineCard';

export default defineMock({
    title: 'Kylo Ren',
    subtitle: 'Force Majeure',
    type: 'leader',
    unique: true,
    cost: 6,
    power: 3,
    hp: 7,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['force', 'first order', 'official'],
    text: 'Action [1 resource, Exhaust]: Attack with a unit. For this attack, it deals combat damage equal to its remaining HP instead of its power.',
    deployBox: 'While a friendly unit is attacking, you may have it deal combat damage equal to its remaining HP instead of its power.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
    printing: { set: 'SKY', number: 3 },
});
