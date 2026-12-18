// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 60b5d7aee6c1883b
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0021045666',
    title: 'San Hill',
    subtitle: 'Chairman of the Banking Clan',
    type: 'unit',
    unique: true,
    cost: 6,
    power: 3,
    hp: 7,
    arena: 'ground',
    aspects: ['cunning', 'villainy'],
    traits: ['official', 'separatist'],
    keywords: ['exploit'],
    text: 'Exploit 3 (While playing this card, defeat up to 3 units you control. This card costs 2 resources less for each unit defeated this way.)\nOn Attack: For each friendly unit that was defeated this phase, ready a friendly resource.',
    printings: [
        { set: 'TWI', number: 186 },
    ],
});
