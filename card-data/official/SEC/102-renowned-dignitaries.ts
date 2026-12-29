// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: d86b620b795dcfd4
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3914945208',
    title: 'Renowned Dignitaries',
    translatedTitles: { de: 'Renommierte Würdenträger', es: 'Dignatarios reconocidos', fr: 'Dignitaires Renommés', it: 'Dignitari Rinomati' },
    type: 'unit',
    cost: 6,
    power: 5,
    hp: 6,
    arena: 'ground',
    aspects: ['command', 'heroism'],
    traits: ['new republic', 'official'],
    keywords: ['overwhelm'],
    text: 'Overwhelm (When attacking an enemy unit, deal excess damage to the opponent\'s base.)\nWhen Played: Heal 2 damage from your base for each friendly Official unit.',
    printings: [
        { set: 'SEC', number: 102 },
    ],
});
