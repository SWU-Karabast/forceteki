// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 1c5f6005efe4cba7
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9503028597',
    title: 'Clone Deserter',
    translatedTitles: { de: 'Desertierter Klon', es: 'Clon desertor', fr: 'Déserteur Clone', it: 'Clone Disertore' },
    type: 'unit',
    cost: 1,
    power: 2,
    hp: 3,
    arena: 'ground',
    aspects: ['command', 'heroism'],
    traits: ['clone', 'fringe'],
    keywords: ['bounty', 'restore'],
    text: 'Restore 1 (When this unit attacks, heal 1 damage from your base.)\nBounty — Draw a card. (When this unit is defeated or captured, your opponent collects its bounty.)',
    printings: [
        { set: 'SHD', number: 95 },
    ],
});
