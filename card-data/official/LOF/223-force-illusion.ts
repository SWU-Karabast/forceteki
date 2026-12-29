// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b191ebee130430c8
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1906860379',
    title: 'Force Illusion',
    translatedTitles: { de: 'Macht-Illusion', es: 'Ilusión de la Fuerza', fr: 'Illusion de Force', it: 'Illusione della Forza' },
    type: 'event',
    cost: 2,
    aspects: ['cunning'],
    traits: ['force', 'trick'],
    keywords: ['sentinel'],
    text: 'Exhaust an enemy unit. A friendly unit gains Sentinel for this phase.',
    printings: [
        { set: 'LOF', number: 223 },
        { set: 'IC27', number: 177 },
    ],
});
