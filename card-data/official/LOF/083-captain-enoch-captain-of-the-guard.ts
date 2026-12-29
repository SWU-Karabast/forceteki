// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 7e99875c202dbd21
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9722568619',
    title: 'Captain Enoch',
    subtitle: 'Captain of the Guard',
    translatedTitles: { es: 'Capitán Enoch', fr: 'Capitaine Enoch', it: 'Capitano Enoch' },
    type: 'unit',
    unique: true,
    cost: 3,
    power: 1,
    hp: 5,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['imperial', 'trooper'],
    keywords: [],
    text: 'This unit gets +1/+0 for each Trooper unit in your discard pile.',
    printings: [
        { set: 'LOF', number: 83 },
    ],
});
