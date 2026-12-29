// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 990ff7fe119b797e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9798324745',
    title: 'The Marauder',
    subtitle: 'A New Home',
    translatedTitles: { de: 'Marauder', es: 'Merodeador', fr: 'Le Marauder', it: 'Marauder' },
    type: 'unit',
    unique: true,
    cost: 7,
    power: 5,
    hp: 7,
    arena: 'space',
    aspects: ['command', 'heroism'],
    traits: ['transport', 'vehicle'],
    keywords: [],
    text: 'While playing this unit, you may choose any number of friendly units. Deal 1 damage to each of them. For each unit chosen this way, this unit costs 1 resource less.',
    printings: [
        { set: 'HMW', number: 125 },
    ],
});
