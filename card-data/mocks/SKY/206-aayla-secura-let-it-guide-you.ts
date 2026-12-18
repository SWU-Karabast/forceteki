import { defineMock } from '../../defineCard';

export default defineMock({
    title: 'Aayla Secura',
    subtitle: 'Let It Guide You',
    type: 'unit',
    unique: true,
    cost: 2,
    power: 3,
    hp: 3,
    arena: 'ground',
    aspects: ['cunning', 'heroism'],
    traits: ['force', 'jedi', 'republic', 'twi\'lek'],
    text: 'On Attack: The next Jedi unit you play this phase enters play ready.',
    printing: { set: 'SKY', number: 206 },
});
