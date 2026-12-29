// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 3c6b0180e2ff30f2
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2639435822',
    title: 'Force Lightning',
    translatedTitles: { de: 'Macht-Blitze', es: 'Rayo de Fuerza', fr: 'Éclairs de Force', it: 'Fulmini di Forza' },
    type: 'event',
    cost: 1,
    aspects: ['aggression', 'villainy'],
    traits: ['force'],
    keywords: [],
    text: 'Choose a unit. It loses all abilities for this phase. Then, if you control a FORCE unit, pay any number of resources and deal 2 damage to the chosen unit for each resource paid this way.',
    printings: [
        { set: 'SOR', number: 138 },
    ],
});
