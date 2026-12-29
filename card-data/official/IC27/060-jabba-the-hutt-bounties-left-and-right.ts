// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b3148e9351e659f9
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1252725992',
    title: 'Jabba the Hutt',
    subtitle: 'Bounties Left and Right',
    translatedTitles: { de: 'Jabba der Hutte', es: 'Jabba el Hutt', fr: 'Jabba le Hutt' },
    type: 'unit',
    unique: true,
    cost: 3,
    power: 0,
    hp: 8,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['hutt', 'underworld'],
    keywords: [],
    text: 'Action [Exhaust]: Choose an enemy unit. For this phase, while that unit is defending, the attacker gets +4/+0.',
    printings: [
        { set: 'IC27', number: 60 },
    ],
});
