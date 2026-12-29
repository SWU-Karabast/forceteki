// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 0bf858100d1b2e1e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2072423003',
    title: 'Corpo Thugs',
    translatedTitles: { de: 'Konzernschläger', es: 'Matones corporativos', fr: 'Brutes Corporatistes', it: 'Scagnozzi Corporativi' },
    type: 'unit',
    cost: 5,
    power: 5,
    hp: 5,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['trooper'],
    keywords: ['raid', 'saboteur'],
    text: 'Raid 2 (This unit gets +2/+0 while attacking.)\nSaboteur (When this unit attacks, ignore Sentinel and defeat the defender\'s Shields.)',
    printings: [
        { set: 'HMW', number: 157 },
    ],
});
