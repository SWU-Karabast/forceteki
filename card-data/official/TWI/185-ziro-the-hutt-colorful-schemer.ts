// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: ef45341644d749ed
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4489623180',
    title: 'Ziro the Hutt',
    subtitle: 'Colorful Schemer',
    translatedTitles: { de: 'Ziro der Hutte', es: 'Ziro el Hutt', fr: 'Ziro Le Hutt' },
    type: 'unit',
    unique: true,
    cost: 5,
    power: 2,
    hp: 8,
    arena: 'ground',
    aspects: ['cunning', 'villainy'],
    traits: ['hutt', 'underworld'],
    keywords: [],
    text: 'When Played: For each opponent, you may exhaust a unit that player controls.\nOn Attack: For each opponent, you may exhaust a resource that player controls.',
    printings: [
        { set: 'TWI', number: 185 },
    ],
});
