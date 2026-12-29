// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 7b2610f1399de9e7
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1574377955',
    title: 'Act of Aggression',
    translatedTitles: { de: 'Aggressive Handlung', es: 'Acto de agresión', fr: 'Acte d\'Agressivité', it: 'Azione Offensiva' },
    type: 'event',
    cost: 4,
    aspects: ['aggression'],
    traits: ['innate'],
    keywords: ['overwhelm'],
    text: 'Draw a card.\nYou may deal 3 damage to a unit.\nGive a friendly unit +3/+0 and Overwhelm for this phase.',
    printings: [
        { set: 'IC27', number: 127 },
    ],
});
