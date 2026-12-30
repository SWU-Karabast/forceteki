// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 79ea83ee04b8832d
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4046328280',
    title: 'Razor Crest',
    subtitle: 'Outfitted Armament',
    type: 'unit',
    unique: true,
    cost: 4,
    power: 3,
    hp: 5,
    arena: 'space',
    aspects: ['aggression'],
    traits: ['mandalorian', 'transport', 'vehicle'],
    keywords: ['saboteur'],
    text: 'Saboteur (When this unit attacks, ignore Sentinel and defeat the defender\'s Shields.)\nOn Attack: You may discard a card from your hand. If you do, this unit gets +2/+0 for this attack.',
    printings: [
        { set: 'ASH', number: 172 },
    ],
});
