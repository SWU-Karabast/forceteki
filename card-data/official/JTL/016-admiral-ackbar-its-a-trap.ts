// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 2d37ae990427c5dd
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7514405173',
    title: 'Admiral Ackbar',
    subtitle: 'It\'s A Trap!',
    translatedTitles: { es: 'Almirante Ackbar', fr: 'Amiral Ackbar', it: 'Ammiraglio Ackbar' },
    type: 'leader',
    unique: true,
    cost: 6,
    power: 3,
    hp: 8,
    arena: 'ground',
    aspects: ['cunning', 'heroism'],
    traits: ['official', 'rebel'],
    keywords: [],
    text: 'Action [1 resource, Exhaust]: Exhaust a non-leader unit. If you do, its controller creates an X-Wing token.',
    deployBox: 'On Attack: You may exhaust a unit. If you do, its controller creates an X-Wing token.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
    printings: [
        { set: 'JTL', number: 16 },
    ],
});
