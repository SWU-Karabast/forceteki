// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 15489eca8d72e7fe
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8575319998',
    title: 'Anakin Skywalker',
    subtitle: 'Destined for Darkness',
    type: 'unit',
    unique: true,
    cost: 5,
    power: 7,
    hp: 4,
    arena: 'ground',
    aspects: ['command', 'heroism'],
    traits: ['force', 'jedi', 'republic'],
    keywords: [],
    text: 'When Defeated: Search your deck for a card named Darth Vader, reveal it, and draw it.\nWhile this unit is in your discard pile, ignore the aspect penalties on cards you play named Darth Vader.',
    printings: [
        { set: 'IC27', number: 78 },
    ],
});
