// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 183c83740765ac32
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1002827363',
    title: 'Naboo Security Force',
    translatedTitles: { de: 'Naboo-Sicherheitskräfte', es: 'Fuerza de seguridad de Naboo', fr: 'Force de Sécurité Naboo', it: 'Squadra di Sicurezza di Naboo' },
    type: 'unit',
    cost: 6,
    power: 5,
    hp: 7,
    arena: 'ground',
    aspects: ['command'],
    traits: ['naboo', 'trooper'],
    keywords: ['sentinel'],
    text: 'When Played/When Defeated: You may disclose Command (reveal a card from your hand with this aspect icon). If you do, give a friendly unit Sentinel for this phase.',
    printings: [
        { set: 'SEC', number: 120 },
    ],
});
