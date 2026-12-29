// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: fe0dc1dd5124a2c7
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9744743320',
    title: 'Captain Pellaeon',
    subtitle: 'Plotting from the Shadows',
    translatedTitles: { es: 'Capitán Pellaeon', fr: 'Capitaine Pellaeon', it: 'Capitano Pellaeon' },
    type: 'unit',
    unique: true,
    cost: 2,
    power: 2,
    hp: 4,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['imperial', 'official'],
    keywords: ['raid'],
    text: 'While a leader unit has been defeated this phase, this unit gains Raid 3. (He gets +3/+0 while attacking.)',
    printings: [
        { set: 'ASH', number: 93 },
    ],
});
