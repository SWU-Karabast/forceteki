// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: aff0a949caaeb233
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6420322033',
    title: 'Enticing Reward',
    translatedTitles: { de: 'Verlockende Belohnung', es: 'Recompensa tentadora', fr: 'Récompense Alléchante', it: 'Ricompensa Allettante' },
    type: 'upgrade',
    cost: 1,
    power: 0,
    hp: 0,
    aspects: ['cunning'],
    traits: ['bounty', 'condition'],
    keywords: ['bounty'],
    text: 'Attached unit gains: “Bounty — Search the top 10 cards of your deck for 2 non-unit cards, reveal them, and draw them. Then, if this unit isn\'t Cunning, discard a card from your hand.”',
    printings: [
        { set: 'SHD', number: 222 },
    ],
});
