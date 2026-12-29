// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 2d7c44b6865c2099
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2277278592',
    title: 'Darth Vader',
    subtitle: 'Twilight of the Apprentice',
    translatedTitles: { fr: 'Dark Vador' },
    type: 'unit',
    unique: true,
    cost: 6,
    power: 5,
    hp: 6,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['force', 'imperial', 'sith'],
    keywords: [],
    text: 'When Played: Give a Shield token to a friendly unit and to an enemy unit.\nOn Attack: Defeat an enemy unit with a Shield token on it.',
    printings: [
        { set: 'LOF', number: 37 },
    ],
});
