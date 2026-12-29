// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 3c63040a8175e794
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9595057518',
    title: 'Special Forces TIE Fighter',
    translatedTitles: { de: 'TIE-Jäger der Spezialeinheit', es: 'Caza TIE de las Fuerzas Especiales', fr: 'Chasseur TIE des Forces Spéciales', it: 'Caccia TIE delle Forze Speciali' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 3,
    arena: 'space',
    aspects: ['aggression', 'villainy'],
    traits: ['fighter', 'first order', 'vehicle'],
    keywords: [],
    text: 'When Played: If an opponent controls more space units than you, ready this unit.',
    printings: [
        { set: 'JTL', number: 135 },
        { set: 'IC27', number: 100 },
    ],
});
