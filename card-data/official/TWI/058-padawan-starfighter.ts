// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 128539444d5fafe7
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4718895864',
    title: 'Padawan Starfighter',
    translatedTitles: { de: 'Padawan-Sternenjäger', es: 'Caza estelar de padawan', fr: 'Chasseur de Padawan', it: 'Astrocaccia da Padawan' },
    type: 'unit',
    cost: 2,
    power: 1,
    hp: 3,
    arena: 'space',
    aspects: ['vigilance'],
    traits: ['fighter', 'jedi', 'republic', 'vehicle'],
    keywords: [],
    text: 'While you control a Force unit or a Force upgrade, this unit gets +1/+1.',
    printings: [
        { set: 'TWI', number: 58 },
        { set: 'LOF', number: 60 },
    ],
});
