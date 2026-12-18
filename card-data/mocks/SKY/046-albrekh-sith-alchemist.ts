import { defineMock } from '../../defineCard';

export default defineMock({
    title: 'Albrekh',
    subtitle: 'Sith Alchemist',
    type: 'unit',
    unique: true,
    cost: 4,
    power: 3,
    hp: 5,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['first order', 'sith'],
    text: 'When Played: Search the top 8 cards of your deck for an upgrade, reveal it, and draw it. The next copy of that card you play this phase costs 2 resources less.',
    printing: { set: 'SKY', number: 46 },
});
