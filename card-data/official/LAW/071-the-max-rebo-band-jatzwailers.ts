// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 10a9bc2efa937109
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6040947512',
    title: 'The Max Rebo Band',
    subtitle: 'Jatz-Wailers',
    translatedTitles: { de: 'Die Max Rebo Band', es: 'La banda de Max Rebo', fr: 'Le Max Rebo Band', it: 'Max Rebo Band' },
    type: 'unit',
    unique: true,
    cost: 3,
    power: 1,
    hp: 5,
    arena: 'ground',
    aspects: ['command', 'cunning'],
    traits: ['musician', 'underworld'],
    keywords: [],
    text: 'When the regroup phase starts: Create a Credit token.',
    printings: [
        { set: 'LAW', number: 71 },
    ],
});
