// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 04451d27dc54c882
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5081383630',
    title: 'Pre Vizsla',
    subtitle: 'Pursuing the Throne',
    type: 'leader',
    unique: true,
    cost: 5,
    power: 4,
    hp: 6,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['mandalorian', 'trooper'],
    keywords: [],
    text: 'Action [1 resource, Exhaust]: Deal damage to a unit equal to the number of cards you\'ve drawn this phase. (This doesn\'t include cards drawn in the regroup phase.)',
    deployBox: 'While you have 3 or more cards in your hand, this unit gains Saboteur.\nWhile you have 6 or more cards in your hand, this unit gets +2/+0.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'TWI', number: 10 },
    ],
});
