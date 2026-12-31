// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b574d2c125619841
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4263394087',
    title: 'Chirrut Îmwe',
    subtitle: 'One With The Force',
    type: 'leader',
    unique: true,
    cost: 5,
    power: 3,
    hp: 5,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['force', 'rebel'],
    keywords: [],
    text: 'Action [Exhaust]: Give a unit +0/+2 for this phase.',
    deployBox: 'During the action phase, this unit isn\'t defeated by having no remaining HP. (During the regroup phase, if he has no remaining HP, defeat him.)',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'SOR', number: 4 },
    ],
});
