// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: d368092861b7c344
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6432884726',
    title: 'Steadfast Battalion',
    translatedTitles: { de: 'Standhaftes Bataillon', es: 'Batallón de leales', fr: 'Bataillon Inébranlable', it: 'Battaglione Incrollabile' },
    type: 'unit',
    cost: 5,
    power: 5,
    hp: 5,
    arena: 'ground',
    aspects: ['command'],
    traits: ['trooper'],
    keywords: ['overwhelm'],
    text: 'Overwhelm (When attacking an enemy unit, deal excess damage to the opponent\'s base.)\nOn Attack: If you control a leader unit, give a friendly unit +2/+2 for this phase.',
    printings: [
        { set: 'SOR', number: 116 },
    ],
});
