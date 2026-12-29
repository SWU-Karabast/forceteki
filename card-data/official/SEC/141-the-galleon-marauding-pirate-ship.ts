// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 24d7827e8eadbc40
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8897596897',
    title: 'The Galleon',
    subtitle: 'Marauding Pirate Ship',
    translatedTitles: { de: 'Galleon', es: 'El Galeón', fr: 'Le Galleon', it: 'Galleon' },
    type: 'unit',
    unique: true,
    cost: 7,
    power: 6,
    hp: 6,
    arena: 'space',
    aspects: ['aggression', 'villainy'],
    traits: ['transport', 'underworld', 'vehicle'],
    keywords: [],
    text: 'When Played: You may disclose Aggression Aggression Villainy (reveal cards from your hand with these aspect icons among them). If you do, create 3 Spy tokens.',
    printings: [
        { set: 'SEC', number: 141 },
    ],
});
