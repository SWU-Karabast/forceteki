// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 06fb74cbd66dd5e8
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2580909557',
    title: 'Qui-Gon Jinn',
    subtitle: 'Student of the Living Force',
    type: 'leader',
    unique: true,
    cost: 6,
    power: 4,
    hp: 7,
    arena: 'ground',
    aspects: ['cunning', 'heroism'],
    traits: ['force', 'jedi', 'republic'],
    keywords: [],
    text: 'Action [Exhaust, use the Force (lose your Force token)]: Return a friendly non-leader unit to its owner\'s hand. Play a non-Villainy unit that costs less than the returned unit from your hand for free.',
    deployBox: 'When this unit completes an attack (and survives): You may return a friendly non-leader unit to its owner\'s hand. Play a non-Villainy unit that costs less than the returned unit from your hand for free.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
    printings: [
        { set: 'LOF', number: 16 },
    ],
});
