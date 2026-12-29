// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f21e45696e747145
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2281320807',
    title: 'Leia Organa',
    subtitle: 'Of A Secret Bloodline',
    type: 'leader',
    unique: true,
    cost: 6,
    power: 4,
    hp: 7,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['new republic', 'official'],
    keywords: [],
    text: 'Action [1 resource, Exhaust]: Disclose Vigilance, Command, Aggression, Cunning, or Heroism (reveal a card from your hand with this aspect icon). If you do, give an Experience token to a unit that doesn\'t share an aspect with the disclosed card.',
    deployBox: 'On Attack: You may disclose Vigilance, Command, Aggression, Cunning, or Heroism. If you do, give an Experience token to a unit that doesn\'t share an aspect with the disclosed card.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
    printings: [
        { set: 'SEC', number: 4 },
    ],
});
