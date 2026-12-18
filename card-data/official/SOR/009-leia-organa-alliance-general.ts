// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 1119ba40400a4c5a
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6514927936',
    title: 'Leia Organa',
    subtitle: 'Alliance General',
    type: 'leader',
    unique: true,
    cost: 5,
    power: 3,
    hp: 6,
    arena: 'ground',
    aspects: ['command', 'heroism'],
    traits: ['official', 'rebel'],
    keywords: ['raid'],
    text: 'Action [exhaust]: Attack with a Rebel unit. Then, you may attack with another Rebel unit.',
    deployBox: 'Raid 1 (This unit gets +1/+0 while attacking.)\n\nWhen this unit completes an attack: You may attack with another Rebel unit. ',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'SOR', number: 9 },
    ],
});
