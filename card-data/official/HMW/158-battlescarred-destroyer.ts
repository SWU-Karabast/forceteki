// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: e36b3a84abc0df34
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0405244910',
    title: 'Battle-Scarred Destroyer',
    translatedTitles: { de: 'Kampferprobter Sternenzerstörer', es: 'Destructor dañado en combate', fr: 'Destroyer Détérioré', it: 'Star Destroyer Martoriato' },
    type: 'unit',
    cost: 6,
    power: 7,
    hp: 8,
    arena: 'space',
    aspects: ['aggression', 'villainy'],
    traits: ['capital ship', 'imperial', 'vehicle'],
    keywords: [],
    text: 'When Played: Deal 4 damage to a friendly unit.',
    printings: [
        { set: 'HMW', number: 158 },
    ],
});
