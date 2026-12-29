// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 4780c6c7a7eac84e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7196274802',
    title: 'Raiding Party',
    translatedTitles: { de: 'Tusken-Angriffstrupp', es: 'Partida de incursores', fr: 'Groupe de Pillards', it: 'Drappello di Predoni' },
    type: 'unit',
    cost: 5,
    power: 0,
    hp: 6,
    arena: 'ground',
    aspects: ['cunning'],
    traits: ['tusken'],
    keywords: ['raid'],
    text: 'Raid 6 (This unit gets +6/+0 while attacking.)\nWhen Played: If you control another Tusken unit or a Tatooine base, you may exhaust a ground unit.',
    printings: [
        { set: 'HMW', number: 230 },
    ],
});
