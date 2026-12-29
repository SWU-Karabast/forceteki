// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 804a3a1f2ff73d5c
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4944397020',
    title: 'Relief Request',
    translatedTitles: { de: 'Hilfegesuch', es: 'Petición de auxilio', fr: 'Requête Humanitaire', it: 'Richiesta di Soccorso' },
    type: 'event',
    cost: 2,
    aspects: ['vigilance'],
    traits: ['law'],
    keywords: [],
    text: 'Heal 3 damage from a unit.\nYou may disclose Vigilance (reveal a card from your hand with this aspect icon). If you do, heal 3 damage from another unit.',
    printings: [
        { set: 'SEC', number: 74 },
    ],
});
