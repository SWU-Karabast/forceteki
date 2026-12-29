// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 9067feb351deb278
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6496365934',
    title: 'Vice Admiral Rampart',
    subtitle: 'On Schedule',
    translatedTitles: { de: 'Vizeadmiral Rampart', es: 'Vicealmirante Rampart', fr: 'Vice-Amiral Rampart', it: 'Viceammiraglio Rampart' },
    type: 'unit',
    unique: true,
    cost: 4,
    power: 3,
    hp: 6,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['imperial', 'official'],
    keywords: [],
    text: 'On Attack: You may disclose Command Command Villainy (reveal cards from your hand with these aspect icons among them). If you do, give an Experience token to each of up to 2 other units.',
    printings: [
        { set: 'SEC', number: 85 },
    ],
});
