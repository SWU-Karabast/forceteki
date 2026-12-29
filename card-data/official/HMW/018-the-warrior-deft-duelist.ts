// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 9e454fadf37981b0
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2327086062',
    title: 'The Warrior',
    subtitle: 'Deft Duelist',
    translatedTitles: { de: 'Die Kriegerin', es: 'La guerrera', fr: 'La Guerrière', it: 'Guerriera' },
    type: 'leader',
    unique: true,
    cost: 5,
    power: 3,
    hp: 6,
    arena: 'ground',
    aspects: ['cunning', 'heroism'],
    traits: ['tusken'],
    keywords: ['ambush', 'raid'],
    text: 'Action [1 resource, Exhaust]: Play a unit with 3 or less power from your hand (paying its cost) and give it Ambush for this phase.',
    deployBox: 'Ambush (When you deploy this leader, she may immediately attack an enemy unit.)\nRaid 1 (This unit gets +1/+0 while attacking.)',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'HMW', number: 18 },
    ],
});
