// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: faf6970598249678
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2541287519',
    title: 'Admiral Ackbar',
    subtitle: 'Assume Attack Coordinates',
    type: 'unit',
    unique: true,
    cost: 5,
    power: 6,
    hp: 6,
    arena: 'ground',
    aspects: ['command', 'heroism'],
    traits: ['official', 'rebel'],
    keywords: [],
    text: 'When Played: You may defeat this unit. If you do, search the top 10 cards of your deck for any number of space units with combined cost 5 or less and play each of them for free.',
    printings: [
        { set: 'ASH', number: 110 },
    ],
});
