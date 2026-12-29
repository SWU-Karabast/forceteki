// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 980949391b01c840
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7877015324',
    title: 'Salvaged Blaster',
    translatedTitles: { de: 'Blaster vom Schrottplatz', es: 'Bláster encontrado', fr: 'Blaster Recyclé', it: 'Blaster di Recupero' },
    type: 'upgrade',
    cost: 2,
    power: 0,
    hp: 0,
    aspects: ['aggression'],
    traits: ['item', 'weapon'],
    keywords: [],
    text: 'Attach to a non-Vehicle unit.\nAction: If this upgrade was discarded from your hand or deck this phase, play it from your discard pile (paying its cost).',
    printings: [
        { set: 'LAW', number: 200 },
    ],
});
