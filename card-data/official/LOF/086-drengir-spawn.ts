// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: ddd80fd36c5651e2
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3092212109',
    title: 'Drengir Spawn',
    translatedTitles: { de: 'Drengir-Brut', es: 'Retoño de drengir', fr: 'Rejeton de Drengir', it: 'Progenie Drengir' },
    type: 'unit',
    cost: 4,
    power: 3,
    hp: 3,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['creature'],
    keywords: ['overwhelm'],
    text: 'Overwhelm\nWhen Attack Ends: If the defending unit was defeated, give a number of Experience tokens to this unit equal to the defeated unit\'s cost.',
    printings: [
        { set: 'LOF', number: 86 },
    ],
});
