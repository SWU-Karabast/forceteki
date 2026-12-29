// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 4bd4d54b96105f7a
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9185282472',
    title: 'Eta-2 Light Interceptor',
    translatedTitles: { de: 'Leichter Eta-2-Abfangjäger', es: 'Interceptor ligero Eta-2', fr: 'Intercepteur Léger Eta-2', it: 'Intercettore Leggero Eta-2' },
    type: 'unit',
    cost: 5,
    power: 3,
    hp: 4,
    arena: 'space',
    aspects: ['heroism'],
    traits: ['fighter', 'republic', 'vehicle'],
    keywords: ['restore'],
    text: 'Restore 2 (When this unit attacks, heal 2 damage from your base.)',
    printings: [
        { set: 'TWI', number: 244 },
        { set: 'IC27', number: 192 },
    ],
});
