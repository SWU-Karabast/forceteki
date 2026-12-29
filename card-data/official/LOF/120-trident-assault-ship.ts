// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: aa832fe94e7688a5
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4199027631',
    title: 'Trident Assault Ship',
    translatedTitles: { de: 'Trident-Angriffsschiff', es: 'Nave de asalto clase Tridente', fr: 'Vaisseau d\'Assaut Trident', it: 'Nave d\'Assalto Trident' },
    type: 'unit',
    cost: 6,
    power: 6,
    hp: 6,
    arena: 'space',
    aspects: ['command'],
    traits: ['separatist', 'transport', 'vehicle'],
    keywords: ['overwhelm'],
    text: 'Overwhelm (When attacking an enemy unit, deal excess damage to the opponent\'s base.)',
    printings: [
        { set: 'LOF', number: 120 },
    ],
});
