// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 529a80979ae74816
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9458579327',
    title: 'Relief Frigate',
    translatedTitles: { de: 'Hilfsgüter-Fregatte', es: 'Fragata de socorro', fr: 'Frégate de Secours', it: 'Fregata da Soccorso' },
    type: 'unit',
    cost: 5,
    power: 3,
    hp: 7,
    arena: 'space',
    aspects: ['vigilance'],
    traits: ['capital ship', 'republic', 'vehicle'],
    keywords: [],
    text: 'When Played: Choose a base. Heal 3 damage from each other base.',
    printings: [
        { set: 'TS26', number: 42 },
    ],
});
