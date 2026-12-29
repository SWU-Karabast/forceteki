// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 722e3c80215ba3ae
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1107172562',
    title: 'Orbiting K-Wing',
    translatedTitles: { de: 'K-Flügler im Orbit', es: 'Ala-K en órbita', fr: 'K-Wing en Orbite', it: 'Ala-K Orbitante' },
    type: 'unit',
    cost: 4,
    power: 4,
    hp: 4,
    arena: 'space',
    aspects: ['aggression'],
    traits: ['fighter', 'vehicle'],
    keywords: ['saboteur'],
    text: 'Saboteur (When this unit attacks, ignore Sentinel and defeat the defender\'s Shields.)',
    printings: [
        { set: 'JTL', number: 166 },
    ],
});
