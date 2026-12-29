// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: bec69278014772d4
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3074091930',
    title: 'Rich Reward',
    translatedTitles: { de: 'Satte Belohnung', es: 'Gratificación generosa', fr: 'Belle Récompense', it: 'Lauta Ricompensa' },
    type: 'upgrade',
    cost: 1,
    power: 0,
    hp: 0,
    aspects: [],
    traits: ['bounty', 'condition'],
    keywords: ['bounty'],
    text: 'Attached unit gains: “Bounty — Give an Experience token to each of up to 2 units.” (When this unit is defeated or captured, its opponent collects its bounty.)',
    printings: [
        { set: 'SHD', number: 261 },
    ],
});
