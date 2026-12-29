// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b4100302b2d11f8d
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9702812601',
    title: 'Nameless Terror',
    translatedTitles: { de: 'Namenloser Schrecken', es: 'Terror innombrable', fr: 'Terreur Sans Nom', it: 'Terrore Senza Nome' },
    type: 'unit',
    cost: 3,
    power: 3,
    hp: 3,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['creature'],
    keywords: [],
    text: 'When Played: You may exhaust a Force unit.\nOn Attack: Each enemy unit loses the Force trait for this phase.',
    printings: [
        { set: 'LOF', number: 33 },
    ],
});
