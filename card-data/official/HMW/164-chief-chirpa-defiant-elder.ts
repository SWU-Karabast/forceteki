// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 9f91fe357a34fb46
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9897192796',
    title: 'Chief Chirpa',
    subtitle: 'Defiant Elder',
    translatedTitles: { de: 'Häuptling Chirpa', es: 'Jefe Chirpa', fr: 'Chef Chirpa', it: 'Capo Chirpa' },
    type: 'unit',
    unique: true,
    cost: 2,
    power: 1,
    hp: 5,
    arena: 'ground',
    aspects: ['aggression', 'heroism'],
    traits: ['ewok'],
    keywords: [],
    text: 'This unit gets +1/+0 for each other friendly Ewok unit.',
    printings: [
        { set: 'HMW', number: 164 },
    ],
});
