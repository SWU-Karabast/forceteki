// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: dc7285930d1efd4e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3711891756',
    title: 'Red Leader',
    subtitle: 'Form Up',
    translatedTitles: { de: 'Rot Eins', es: 'Jefe Rojo', it: 'Capo Rosso' },
    type: 'unit',
    unique: true,
    cost: 4,
    power: 3,
    hp: 4,
    arena: 'space',
    aspects: ['command', 'heroism'],
    traits: ['fighter', 'rebel', 'vehicle'],
    keywords: [],
    text: 'This unit costs 1 resource less to play for each friendly Pilot unit and upgrade.\nWhen a Pilot upgrade attaches to this unit: Create an X-Wing token.',
    printings: [
        { set: 'JTL', number: 101 },
    ],
});
