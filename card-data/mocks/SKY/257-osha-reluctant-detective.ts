import { defineMock } from '../../defineCard';

export default defineMock({
    title: 'Osha',
    subtitle: 'Reluctant Detective',
    type: 'unit',
    unique: true,
    cost: 4,
    power: 4,
    hp: 3,
    arena: 'ground',
    aspects: ['heroism'],
    traits: ['force'],
    keywords: ['ambush'],
    text: 'Ambush\nWhen Attack or Defense Ends: You may purge a card from a discard pile. If you do, give an Experience token to this unit. (A purged card is removed from the game.)',
    printing: { set: 'SKY', number: 257 },
});
