// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 3dffbf8008c62b86
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3937106144',
    title: 'Devaronian Doorbuster',
    translatedTitles: { de: 'Devaronianischer Türstürmer', es: 'Allanador devaroniano', fr: 'Casseur Devaronien', it: 'Sfondaporte Devaroniano' },
    type: 'unit',
    cost: 2,
    power: 3,
    hp: 2,
    arena: 'ground',
    aspects: ['command', 'cunning'],
    traits: ['underworld'],
    keywords: ['restore', 'saboteur'],
    text: 'Restore 1 (When this unit attacks, heal 1 damage from your base.)\nSaboteur (When this unit attacks, ignore Sentinel and defeat the defender\'s Shields.)',
    printings: [
        { set: 'LAW', number: 70 },
    ],
});
