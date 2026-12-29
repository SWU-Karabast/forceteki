// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: a720947da25a93e6
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7884088000',
    title: 'Armored Saber Tank',
    translatedTitles: { de: 'Säbel-Kampfpanzer', es: 'Tanque blindado clase Sable', fr: 'Char Blindé Saber', it: 'Carro Corazzato Saber' },
    type: 'unit',
    cost: 6,
    power: 5,
    hp: 5,
    arena: 'ground',
    aspects: ['heroism'],
    traits: ['republic', 'tank', 'vehicle'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'TWI', number: 245 },
    ],
});
