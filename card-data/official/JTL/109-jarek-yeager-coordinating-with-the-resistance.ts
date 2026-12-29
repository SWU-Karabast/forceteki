// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b82c8f5835ac11a2
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9706341387',
    title: 'Jarek Yeager',
    subtitle: 'Coordinating With The Resistance',
    type: 'unit',
    unique: true,
    cost: 2,
    power: 2,
    hp: 3,
    arena: 'ground',
    aspects: ['command'],
    traits: ['pilot', 'resistance'],
    keywords: ['piloting', 'sentinel'],
    pilotText: 'Piloting [2 resources Command] (You may play this as an upgrade on a friendly Vehicle without a Pilot.)\nWhile you control a ground unit and a space unit, attached unit gains Sentinel.',
    printings: [
        { set: 'JTL', number: 109 },
    ],
});
