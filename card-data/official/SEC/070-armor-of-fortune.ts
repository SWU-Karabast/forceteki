// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: e9a0fc0bc239c3fe
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0024944513',
    title: 'Armor of Fortune',
    translatedTitles: { de: 'Glücksrüstung', es: 'Protección fortuita', fr: 'Armure de Fortune', it: 'Armatura di Fortuna' },
    type: 'upgrade',
    cost: 2,
    power: 0,
    hp: 0,
    aspects: ['vigilance'],
    traits: ['armor', 'item'],
    keywords: ['plot'],
    text: 'Plot (When you deploy a leader, you may play this card from your resources, paying its cost. Replace it with the top card of your deck.)',
    printings: [
        { set: 'SEC', number: 70 },
    ],
});
