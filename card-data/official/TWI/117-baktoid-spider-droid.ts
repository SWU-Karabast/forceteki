// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: c044573a3d8a409d
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5243634234',
    title: 'Baktoid Spider Droid',
    translatedTitles: { de: 'Baktoid-Spinnendroide', es: 'Droide araña baktoide', fr: 'Droïde Araignée Baktoid', it: 'Droide Ragno Baktoid' },
    type: 'unit',
    cost: 8,
    power: 5,
    hp: 6,
    arena: 'ground',
    aspects: ['command'],
    traits: ['droid', 'separatist', 'walker'],
    keywords: ['ambush', 'exploit'],
    text: 'Exploit 2 (While playing this card, defeat up to 2 units you control. This card costs 2 resources less for each unit defeated this way.)\nAmbush (When you play this unit, it may attack an enemy unit.)',
    printings: [
        { set: 'TWI', number: 117 },
    ],
});
