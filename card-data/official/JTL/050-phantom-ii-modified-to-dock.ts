// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: e159e70c74b9cdd9
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5306772000',
    title: 'Phantom II',
    subtitle: 'Modified to Dock',
    type: 'unit',
    unique: true,
    cost: 3,
    power: 3,
    hp: 3,
    arena: 'space',
    aspects: ['heroism', 'vigilance'],
    traits: ['rebel', 'spectre', 'transport', 'vehicle'],
    keywords: ['grit'],
    text: 'Grit\nAction [1 resource]: If this card is a unit, attach it as an upgrade to The Ghost. (It\'s no longer a unit. Defeat all upgrades on it and remove all damage from it.)\nAttached unit gets +3/+3 and gains Grit.',
    printings: [
        { set: 'JTL', number: 50 },
    ],
});
