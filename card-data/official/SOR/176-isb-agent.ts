// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 3abf33b65ac8161f
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5154172446',
    title: 'ISB Agent',
    translatedTitles: { es: 'Agente de la OSI', fr: 'Agent du BSI', it: 'Agente dell\'ISB' },
    type: 'unit',
    cost: 1,
    power: 1,
    hp: 3,
    arena: 'ground',
    aspects: ['cunning', 'villainy'],
    traits: ['imperial'],
    keywords: [],
    text: 'When Played: You may reveal an event from your hand. If you do, deal 1 damage to a unit.',
    printings: [
        { set: 'SOR', number: 176 },
        { set: 'SEC', number: 184 },
    ],
});
