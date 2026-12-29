// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: a016245c20f9dced
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6942187067',
    title: 'Clone Commander Cody',
    subtitle: 'Loyal to the Republic',
    translatedTitles: { de: 'Klon-Commander Cody', es: 'Comandante clon Cody', fr: 'Commandant Clone Cody', it: 'Clone Comandante Cody' },
    type: 'unit',
    unique: true,
    cost: 4,
    power: 4,
    hp: 4,
    arena: 'ground',
    aspects: ['command', 'heroism'],
    traits: ['clone', 'republic', 'trooper'],
    keywords: [],
    text: 'When another friendly Republic unit enters play: Give an Experience token to it.',
    printings: [
        { set: 'IC27', number: 76 },
    ],
});
