// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 7215031039755fd4
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7270736993',
    title: 'Unrefusable Offer',
    translatedTitles: { de: 'Unwiderstehliches Angebot', es: 'Oferta irrechazable', fr: 'Une Offre Impossible à Refuser', it: 'Offerta Irrifiutabile' },
    type: 'upgrade',
    cost: 2,
    power: 0,
    hp: 0,
    aspects: ['cunning'],
    traits: ['bounty', 'condition'],
    keywords: ['bounty'],
    text: 'Attach to a non-leader unit.\nAttached unit gains: “Bounty — Play this unit from its owner\'s discard pile or from capture for free (under your control). It enters play ready. At the start of the regroup phase, defeat it.”',
    printings: [
        { set: 'SHD', number: 226 },
    ],
});
