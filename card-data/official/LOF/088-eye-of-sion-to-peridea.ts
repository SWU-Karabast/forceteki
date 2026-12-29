// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 00dd16152373ef73
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6180656125',
    title: 'Eye of Sion',
    subtitle: 'To Peridea',
    translatedTitles: { es: 'El Ojo de Sión', fr: 'Œil de Sion', it: 'Occhio di Sion' },
    type: 'unit',
    unique: true,
    cost: 6,
    power: 4,
    hp: 7,
    arena: 'space',
    aspects: ['command', 'villainy'],
    traits: ['imperial', 'transport', 'vehicle'],
    keywords: ['ambush', 'hidden', 'overwhelm', 'restore'],
    text: 'Hidden\nAmbush\nOverwhelm\nRestore 1',
    printings: [
        { set: 'LOF', number: 88 },
    ],
});
