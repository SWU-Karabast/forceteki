import { defineMock } from '../../defineCard';

export default defineMock({
    title: 'Night Buzzard',
    subtitle: 'Floating Dungeon',
    type: 'unit',
    unique: true,
    cost: 6,
    power: 4,
    hp: 8,
    arena: 'space',
    aspects: ['command', 'villainy'],
    traits: ['first order', 'vehicle', 'transport'],
    keywords: ['sentinel', 'overwhelm'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)\nOverwhelm (When attacking an enemy unit, deal excess damage to the opponent\'s base.)',
    printing: { set: 'SKY', number: 103 },
});
