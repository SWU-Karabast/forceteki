// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: d631faf8c1d7fbe6
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9937756875',
    title: 'Invasion Control Ship',
    translatedTitles: { de: 'Invasionskontrollschiff', es: 'Nave de control de droides', fr: 'Vaisseau de Contrôle d\'Invasion', it: 'Nave Controllo dell\'Invasione' },
    type: 'unit',
    cost: 7,
    power: 5,
    hp: 9,
    arena: 'space',
    aspects: ['aggression'],
    traits: ['capital ship', 'separatist', 'vehicle'],
    keywords: ['raid'],
    text: 'Friendly Droid units gain Raid 2.',
    printings: [
        { set: 'LOF', number: 169 },
    ],
});
