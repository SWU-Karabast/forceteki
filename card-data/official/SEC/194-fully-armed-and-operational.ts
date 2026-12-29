// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 1b6e4cfdb5873675
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5736131351',
    title: 'Fully Armed and Operational',
    translatedTitles: { de: 'Voll einsatzbereit und bewaffnet', es: 'Armada y en perfecto funcionamiento', fr: 'Armée et Pleinement Opérationnelle', it: 'Perfettamente Attrezzata' },
    type: 'event',
    cost: 1,
    aspects: ['cunning', 'villainy'],
    traits: ['trick'],
    keywords: ['ambush', 'plot'],
    text: 'If an opponent attacked your base during their previous action this phase, play a unit from your hand. Give it Ambush for this phase.\nPlot',
    printings: [
        { set: 'SEC', number: 194 },
    ],
});
