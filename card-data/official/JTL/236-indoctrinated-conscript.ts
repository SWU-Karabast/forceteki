// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 48eba7f5d5050586
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3356393152',
    title: 'Indoctrinated Conscript',
    translatedTitles: { de: 'Indoktrinierter Wehrpflichtiger', es: 'Recluta adoctrinado', fr: 'Conscrit Endoctriné', it: 'Coscritto Indottrinato' },
    type: 'unit',
    cost: 1,
    power: 1,
    hp: 2,
    arena: 'ground',
    aspects: ['villainy'],
    traits: ['first order', 'pilot'],
    keywords: ['piloting'],
    pilotText: 'Piloting [1 resource Villainy] (You may play this as an upgrade on a friendly Vehicle without a Pilot.)',
    printings: [
        { set: 'JTL', number: 236 },
    ],
});
