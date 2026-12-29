// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 01c4de080d976d03
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3438557190',
    title: 'Flash the Vents',
    translatedTitles: { de: 'Düsen überhitzen', es: 'Lanzar un fogonazo', fr: 'Aveugler avec ses Réacteurs', it: 'Scarichi Abbaglianti' },
    type: 'event',
    cost: 1,
    aspects: ['aggression'],
    traits: ['gambit'],
    keywords: ['overwhelm'],
    text: 'Attack with a unit. It gets +2/+0 and gains Overwhelm for this attack. After completing this attack, if that unit damaged a base, defeat that unit.',
    printings: [
        { set: 'LAW', number: 205 },
    ],
});
