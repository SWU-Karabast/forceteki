// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: e412892087836092
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7755474526',
    title: 'Talzin\'s Shuttle',
    subtitle: 'Mysterious Arrival',
    translatedTitles: { de: 'Talzins Shuttle', es: 'Lanzadera de Talzin', fr: 'Navette de Talzin', it: 'Navetta di Talzin' },
    type: 'unit',
    unique: true,
    cost: 3,
    power: 2,
    hp: 4,
    arena: 'space',
    aspects: ['aggression', 'vigilance'],
    traits: ['night', 'transport', 'vehicle'],
    keywords: ['raid'],
    text: 'Raid 1 (This unit gets +1/+0 while attacking.)\nWhen Played: If an opponent played 2 or more cards this phase, you may give 2 Weakness tokens to a unit.',
    printings: [
        { set: 'HMW', number: 40 },
    ],
});
