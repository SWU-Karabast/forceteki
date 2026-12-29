// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 7f1ce608fe85a5b3
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6228218834',
    title: 'Tactical Heavy Bomber',
    translatedTitles: { de: 'Schwerer taktischer Bomber', es: 'Bombardero pesado táctico', fr: 'Bombardier Tactique Lourd', it: 'Bombardiere Pesante Tattico' },
    type: 'unit',
    cost: 5,
    power: 3,
    hp: 5,
    arena: 'space',
    aspects: ['aggression', 'heroism'],
    traits: ['resistance', 'transport', 'vehicle'],
    keywords: [],
    text: 'On Attack: Deal indirect damage equal to this unit\'s power to the defending player. If a base is damaged this way, draw a card. (That player assigns that much unpreventable damage among their base and units.)',
    printings: [
        { set: 'JTL', number: 152 },
    ],
});
