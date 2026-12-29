// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 72b96ef85992a4bd
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1990020761',
    title: 'Shuttle Tydirium',
    subtitle: 'Fly Casual',
    translatedTitles: { de: 'Raumfähre Tydirium', es: 'Lanzadera Tydirium', fr: 'Navette Tydirium', it: 'Navetta Tydirium' },
    type: 'unit',
    unique: true,
    cost: 3,
    power: 2,
    hp: 4,
    arena: 'space',
    aspects: ['cunning', 'heroism'],
    traits: ['rebel', 'transport', 'vehicle'],
    keywords: [],
    text: 'On Attack: Discard a card from your deck. If it has an odd cost, you may give an Experience token to another unit.',
    printings: [
        { set: 'JTL', number: 200 },
    ],
});
