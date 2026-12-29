// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: dd73740c50f3fccc
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5195040705',
    title: 'Bravo Squadron Fighter',
    translatedTitles: { de: 'Jäger der Bravo-Staffel', es: 'Caza del Escuadrón Bravo', fr: 'Chasseur de l\'Escadron Bravo', it: 'Caccia della Squadriglia Bravo' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 3,
    arena: 'space',
    aspects: ['cunning', 'heroism'],
    traits: ['fighter', 'naboo', 'vehicle'],
    keywords: ['saboteur'],
    text: 'Saboteur (When this unit attacks, ignore Sentinel and defeat the defender\'s Shields.)',
    printings: [
        { set: 'SEC', number: 199 },
        { set: 'IC27', number: 152 },
    ],
});
