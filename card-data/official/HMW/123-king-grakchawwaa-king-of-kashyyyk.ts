// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b0980a9dc40b2659
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0958357863',
    title: 'King Grakchawwaa',
    subtitle: 'King of Kashyyyk',
    translatedTitles: { de: 'König Grakchawwaa', es: 'Rey Grakchawwaa', fr: 'Roi Grakchawwaa', it: 'Re Grakchawwaa' },
    type: 'unit',
    unique: true,
    cost: 6,
    power: 6,
    hp: 6,
    arena: 'ground',
    aspects: ['command', 'heroism'],
    traits: ['official', 'wookiee'],
    keywords: [],
    text: 'When Played: For each other friendly Wookiee unit, resource the top card of your deck. Ready each card resourced this way.',
    printings: [
        { set: 'HMW', number: 123 },
    ],
});
