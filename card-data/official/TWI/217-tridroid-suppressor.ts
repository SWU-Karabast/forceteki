// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b5ff3f4dd047f877
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6700679522',
    title: 'Tri-Droid Suppressor',
    translatedTitles: { de: 'Tri-Droiden-Unterdrücker', es: 'Tridroide de supresión', fr: 'Tri-Droïde de Suppression', it: 'Tri-Droide Soppressore' },
    type: 'unit',
    cost: 7,
    power: 4,
    hp: 7,
    arena: 'ground',
    aspects: ['cunning'],
    traits: ['droid', 'separatist', 'vehicle', 'walker'],
    keywords: ['exploit'],
    text: 'Exploit 2 (While playing this card, defeat up to 2 units you control. This card costs 2 resources less for each unit defeated this way.)\nWhen Played: Exhaust an enemy ground unit.',
    printings: [
        { set: 'TWI', number: 217 },
    ],
});
