// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 36cc1026c5d37728
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2418476827',
    title: 'Jabba the Hutt',
    subtitle: 'Crime Boss',
    translatedTitles: { de: 'Jabba der Hutte', es: 'Jabba el Hutt', fr: 'Jabba le Hutt' },
    type: 'leader',
    unique: true,
    cost: 6,
    power: 3,
    hp: 9,
    arena: 'ground',
    aspects: ['cunning', 'villainy'],
    traits: ['hutt', 'underworld'],
    keywords: ['ambush'],
    text: 'Action [1 resource, Exhaust, return a friendly Underworld unit to its owner\'s hand]: Create a Credit token.',
    deployBox: 'Action: Play an Underworld unit from your hand. If you defeated a Credit while paying its cost, that unit gains Ambush for this phase.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
    printings: [
        { set: 'LAW', number: 15 },
    ],
});
