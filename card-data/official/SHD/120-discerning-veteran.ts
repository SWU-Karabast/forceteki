// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 82ffb0d9c00686d6
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9765804063',
    title: 'Discerning Veteran',
    translatedTitles: { de: 'Scharfsinniger Veteran', es: 'Veterano perspicaz', fr: 'Vétéran Sagace', it: 'Veterano Accorto' },
    type: 'unit',
    cost: 5,
    power: 3,
    hp: 4,
    arena: 'ground',
    aspects: ['command'],
    traits: ['bounty hunter'],
    keywords: [],
    text: 'When Played: This unit captures an enemy non-leader ground unit. (Put the captured card facedown under this unit until this unit leaves play.)',
    printings: [
        { set: 'SHD', number: 120 },
    ],
});
