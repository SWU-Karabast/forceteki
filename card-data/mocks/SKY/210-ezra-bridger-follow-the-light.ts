import { defineMock } from '../../defineCard';

export default defineMock({
    title: 'Ezra Bridger',
    subtitle: 'Follow the Light',
    type: 'unit',
    unique: true,
    cost: 3,
    power: 3,
    hp: 4,
    arena: 'ground',
    aspects: ['cunning', 'heroism'],
    traits: ['force', 'jedi', 'new republic', 'spectre'],
    text: 'When Played: You may discard a card from your hand. If you do, return a non-leader unit that costs the same as the discarded card to its owner\'s hand.',
    printing: { set: 'SKY', number: 210 },
});
