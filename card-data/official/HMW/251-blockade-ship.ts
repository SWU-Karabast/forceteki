// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 9f8600d2b4e91694
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8431210052',
    title: 'Blockade Ship',
    translatedTitles: { de: 'Blockadeschiff', es: 'Nave de bloqueo', fr: 'Vaisseau de Blocus', it: 'Nave del Blocco' },
    type: 'unit',
    cost: 8,
    power: 5,
    hp: 8,
    arena: 'space',
    aspects: ['villainy'],
    traits: ['capital ship', 'separatist', 'vehicle'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)\nEnemy ground units get –1/–0 while attacking.',
    printings: [
        { set: 'HMW', number: 251 },
    ],
});
