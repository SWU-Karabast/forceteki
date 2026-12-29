// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: ba02e8d63497d131
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6515230001',
    title: 'Pantoran Starship Thief',
    translatedTitles: { de: 'Raumschiffdieb von Pantora', es: 'Ladrón de astronaves pantorano', fr: 'Voleur de Vaisseau Pantoran', it: 'Ladro di Astronavi Pantorano' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 2,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['pilot', 'underworld'],
    keywords: [],
    text: 'When Played: You may pay 3 resources. If you do, attach this unit as an upgrade to a Fighter or Transport unit without a Pilot on it. Take control of that unit.',
    epicAction: 'When this upgrade detaches from a unit: That unit\'s owner takes control of it.',
    printings: [
        { set: 'JTL', number: 83 },
    ],
});
