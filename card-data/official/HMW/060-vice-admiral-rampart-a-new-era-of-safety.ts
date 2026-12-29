// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: cde61607d7fc5c95
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9604498190',
    title: 'Vice Admiral Rampart',
    subtitle: 'A New Era of Safety',
    translatedTitles: { de: 'Vizeadmiral Rampart', es: 'Vicealmirante Rampart', fr: 'Vice-Amiral Rampart', it: 'Viceammiraglio Rampart' },
    type: 'unit',
    unique: true,
    cost: 2,
    power: 1,
    hp: 5,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['imperial', 'official'],
    keywords: [],
    text: 'If an upgrade on your base would be defeated, you may defeat this unit instead.',
    printings: [
        { set: 'HMW', number: 60 },
    ],
});
