// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 34b185f64e2df5c6
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9227411088',
    title: 'Clone Heavy Gunner',
    translatedTitles: { de: 'Schwerer Klonschütze', es: 'Clon con arma pesada', fr: 'Artilleur Lourd Clone', it: 'Clone Artigliere' },
    type: 'unit',
    cost: 2,
    power: 1,
    hp: 3,
    arena: 'ground',
    aspects: ['aggression'],
    traits: ['clone', 'republic', 'trooper'],
    keywords: ['coordinate'],
    text: 'Coordinate — This unit gets +2/+0. (Gain this ability while you control 3 or more units.)',
    printings: [
        { set: 'TWI', number: 158 },
    ],
});
