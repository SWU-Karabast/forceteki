// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 9a4fa143eeb6d524
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8287246260',
    title: 'Droid Missile Platform',
    translatedTitles: { de: 'Droiden-Raketenplattform', es: 'Plataforma droide lanzamisiles', fr: 'Plateforme à Missiles Droïde', it: 'Droide Piattaforma Lanciamissili' },
    type: 'unit',
    cost: 3,
    power: 4,
    hp: 2,
    arena: 'space',
    aspects: ['aggression'],
    traits: ['droid', 'separatist', 'transport', 'vehicle'],
    keywords: [],
    text: 'When Defeated: Deal 3 indirect damage to a player. (They assign 3 unpreventable damage among their base and units.)',
    printings: [
        { set: 'JTL', number: 162 },
    ],
});
