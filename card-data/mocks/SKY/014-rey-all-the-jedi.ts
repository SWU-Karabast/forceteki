import { defineMock } from '../../defineCard';

export default defineMock({
    title: 'Rey',
    subtitle: 'All the Jedi',
    type: 'leader',
    unique: true,
    cost: 7,
    power: 5,
    hp: 8,
    arena: 'ground',
    aspects: ['aggression', 'heroism'],
    traits: ['force', 'jedi', 'resistance'],
    text: 'Action [Exhaust]: Play a unit (paying its cost). If you do, search the top 3 cards of your deck for a Jedi card and discard it. (Put the other cards on the bottom of your deck in a random order.)',
    deployBox: 'When Deployed: You may inherit Jedi. This unit uses the "When Played" abilities of the inherited card as if she were just played.\nOn Attack: You may inherit Jedi. This unit uses the "On Attack" abilities of the inherited card.',
    epicAction: 'Epic Action: If you control 7 or more resources, deploy this leader.',
    printing: { set: 'SKY', number: 14 },
});
