// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 76be3a8bfb6e2ce7
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8785481268',
    title: 'Remnant Interceptor',
    translatedTitles: { de: 'Abfangjäger der Reste des Imperiums', es: 'Interceptor del Remanente', fr: 'Intercepteur Subsistant', it: 'Intercettore dei Resti Imperiali' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 2,
    arena: 'space',
    aspects: ['command', 'villainy'],
    traits: ['fighter', 'imperial', 'vehicle'],
    keywords: ['restore', 'support'],
    text: 'Support (When you play this unit, you may attack with another unit. It gains this unit\'s other abilities for this attack.)\nRestore 1 (When this unit attacks, heal 1 damage from your base.)',
    printings: [
        { set: 'ASH', number: 95 },
    ],
});
