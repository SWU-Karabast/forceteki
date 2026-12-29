// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 54697785dadc311e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7898172309',
    title: 'Bo-Katan\'s Gauntlet',
    subtitle: 'Reinforce from Above',
    translatedTitles: { de: 'Bo-Katans Gauntlet', es: 'Guantelete de Bo–Katan', fr: 'Gauntlet de Bo-Katan', it: 'Gauntlet di Bo-Katan' },
    type: 'unit',
    unique: true,
    cost: 5,
    power: 4,
    hp: 5,
    arena: 'space',
    aspects: ['heroism', 'vigilance'],
    traits: ['mandalorian', 'transport', 'vehicle'],
    keywords: ['restore'],
    text: 'Restore 1\nEach other friendly non-token unit gains: “When Defeated: Create a Mandalorian token.”',
    printings: [
        { set: 'ASH', number: 63 },
    ],
});
