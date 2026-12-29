// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: a83fd48ca760c0ab
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2548963403',
    title: 'Syndicate Security',
    translatedTitles: { de: 'Sicherheitsdienst des Syndikats', es: 'Seguridad del Sindicato', fr: 'Sécurité du Syndicat', it: 'Sicurezza del Sindacato' },
    type: 'unit',
    cost: 5,
    power: 4,
    hp: 6,
    arena: 'ground',
    aspects: ['vigilance'],
    traits: ['trooper', 'underworld'],
    keywords: ['grit'],
    text: 'Grit (This unit gets +1/+0 for each damage on it.)',
    printings: [
        { set: 'LAW', number: 123 },
    ],
});
