// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: c4d38a31602f4dc4
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0284286472',
    title: 'Asajj Ventress',
    subtitle: 'Ambitious Apprentice',
    type: 'leader',
    unique: true,
    cost: 5,
    power: 3,
    hp: 5,
    arena: 'ground',
    aspects: ['cunning', 'villainy'],
    traits: ['force', 'separatist', 'sith'],
    keywords: ['hidden'],
    text: 'Action [Exhaust]: Attack with a token unit. It gets +1/+0 for this attack.',
    deployBox: 'Hidden (This unit can\'t be attacked if she was deployed this phase.) \nWhile you\'ve attacked with a token unit this phase, this unit gets +2/+0.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'TS26', number: 7 },
    ],
});
