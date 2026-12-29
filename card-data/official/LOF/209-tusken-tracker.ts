// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: bf6a4cd6ff16ab9f
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1548886844',
    title: 'Tusken Tracker',
    translatedTitles: { de: 'Tusken-Fährtenleser', es: 'Rastreador tusken', fr: 'Traqueur Tusken', it: 'Inseguitore Tusken' },
    type: 'unit',
    cost: 3,
    power: 2,
    hp: 4,
    arena: 'ground',
    aspects: ['cunning'],
    traits: ['tusken'],
    keywords: ['hidden', 'raid'],
    text: 'Raid 2 (This unit gets +2/+0 while attacking.)\nWhen Played: Each enemy unit loses Hidden for this phase.',
    printings: [
        { set: 'LOF', number: 209 },
    ],
});
