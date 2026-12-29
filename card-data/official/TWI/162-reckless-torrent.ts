// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 34ffab2674c80a1e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2298508689',
    title: 'Reckless Torrent',
    translatedTitles: { de: 'Waghalsiger Torrent-Sternenjäger', es: 'Caza Torrente temerario', fr: 'Torrent Imprudent', it: 'Torrent Spericolato' },
    type: 'unit',
    cost: 3,
    power: 3,
    hp: 1,
    arena: 'space',
    aspects: ['aggression'],
    traits: ['fighter', 'republic', 'vehicle'],
    keywords: ['coordinate'],
    text: 'Coordinate — When Played: You may deal 2 damage to a friendly unit and 2 damage to an enemy unit in the same arena. (Gain this ability while you control 3 or more units, including this one.)',
    printings: [
        { set: 'TWI', number: 162 },
    ],
});
