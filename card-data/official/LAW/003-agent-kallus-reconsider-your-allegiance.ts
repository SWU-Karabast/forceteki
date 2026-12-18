// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: aeea005553b4d154
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9236732601',
    title: 'Agent Kallus',
    subtitle: 'Reconsider Your Allegiance',
    type: 'leader',
    unique: true,
    cost: 5,
    power: 3,
    hp: 6,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['imperial', 'trooper'],
    keywords: [],
    text: 'Action [1 resource, Exhaust]: Play a card from your hand, ignoring its aspect penalties.',
    deployBox: 'Action [1 resource]: Play a card from your hand, ignoring its aspect penalties.\nWhen you play a Heroism card: Heal 2 damage from your base.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'LAW', number: 3 },
    ],
});
