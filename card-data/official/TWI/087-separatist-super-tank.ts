// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: fb933575bd4225b4
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9283787549',
    title: 'Separatist Super Tank',
    translatedTitles: { de: 'Superpanzer der Separatisten', es: 'Supertanque separatista', fr: 'Super Tank Séparatiste', it: 'Supercarro Separatista' },
    type: 'unit',
    cost: 9,
    power: 8,
    hp: 8,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['separatist', 'tank', 'vehicle'],
    keywords: ['exploit'],
    text: 'Exploit 3 (While playing this card, defeat up to 3 units you control. This card costs 2 resources less for each unit defeated this way.)',
    printings: [
        { set: 'TWI', number: 87 },
    ],
});
