// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 36fd20b198755409
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2151430798',
    title: 'Guavian Antagonizer',
    translatedTitles: { de: 'Guavianischer Provokateur', es: 'Antagonista guaviano', fr: 'Antagoniste Guavien', it: 'Antagonista della Guavian' },
    type: 'unit',
    cost: 1,
    power: 2,
    hp: 3,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['trooper', 'underworld'],
    keywords: ['bounty', 'saboteur'],
    text: 'Saboteur (When this unit attacks, ignore Sentinel and defeat the defender\'s Shields.)\nBounty — Draw a card. (When this unit is defeated or captured, your opponent collects its bounty.)',
    printings: [
        { set: 'SHD', number: 134 },
    ],
});
