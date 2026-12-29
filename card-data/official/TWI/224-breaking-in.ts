// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 6cf239fc34b7653a
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4910017138',
    title: 'Breaking In',
    translatedTitles: { de: 'Einbruch', es: 'Intrusión', fr: 'Intrusion', it: 'Infiltrazione' },
    type: 'event',
    cost: 2,
    aspects: ['cunning'],
    traits: ['tactic'],
    keywords: ['saboteur'],
    text: 'Attack with a unit. It gets +2/+0 and gains Saboteur for this attack. (When this unit attacks, ignore Sentinel and defeat the defender\'s Shields.)',
    printings: [
        { set: 'TWI', number: 224 },
        { set: 'IC27', number: 176 },
    ],
});
