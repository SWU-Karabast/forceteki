// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: e863d77f9aee9cd7
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1988563155',
    title: 'Dryden Vos',
    subtitle: 'I Never Ask Twice',
    type: 'leader',
    unique: true,
    cost: 7,
    power: 5,
    hp: 7,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['underworld'],
    keywords: ['ambush', 'overwhelm'],
    text: 'Action [Exhaust, discard a card that costs 6 or more from your hand]: Play a unit that costs 5 or less from your hand (paying its cost). It gains Ambush for this phase.',
    deployBox: 'Overwhelm\nAction [discard a card from your hand]: Play a unit from your hand (paying its cost). It gains Ambush for this phase.',
    epicAction: 'Epic Action: If you control 7 or more resources, deploy this leader.',
    printings: [
        { set: 'SEC', number: 7 },
    ],
});
