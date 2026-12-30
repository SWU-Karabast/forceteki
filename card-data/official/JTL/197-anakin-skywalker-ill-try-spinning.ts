// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 6e75b8763f59afaa
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8523415830',
    title: 'Anakin Skywalker',
    subtitle: 'I\'ll Try Spinning',
    type: 'unit',
    unique: true,
    cost: 2,
    power: 2,
    hp: 3,
    arena: 'ground',
    aspects: ['cunning', 'heroism'],
    traits: ['force', 'fringe', 'pilot'],
    keywords: ['piloting'],
    pilotText: 'Piloting [2 resources Cunning Heroism] (You may play this as an upgrade on a friendly Vehicle without a Pilot.)\nWhen attached unit\'s attack ends: If it survived, you may return this upgrade to its owner\'s hand.',
    printings: [
        { set: 'JTL', number: 197 },
    ],
});
