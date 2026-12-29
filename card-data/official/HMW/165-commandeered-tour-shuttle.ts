// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b26cc3977082a6c3
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4304460989',
    title: 'Commandeered Tour Shuttle',
    translatedTitles: { de: 'Gekapertes Tour-Shuttle', es: 'Lanzadera turística requisada', fr: 'Navette Touristique Réquisitionnée', it: 'Navetta Turistica Requisita' },
    type: 'unit',
    cost: 3,
    power: 2,
    hp: 2,
    arena: 'space',
    aspects: ['aggression', 'heroism'],
    traits: ['rebel', 'transport', 'vehicle'],
    keywords: [],
    text: 'When Played: You may ready another unit with 3 or less power.',
    printings: [
        { set: 'HMW', number: 165 },
    ],
});
