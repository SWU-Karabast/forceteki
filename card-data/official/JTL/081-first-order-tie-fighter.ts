// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: aca963ec81f7f170
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1034181657',
    title: 'First Order TIE Fighter',
    translatedTitles: { de: 'TIE-Jäger der Ersten Ordnung', es: 'Caza TIE de la Primera Orden', fr: 'Chasseur TIE du Premier Ordre', it: 'Caccia TIE del Primo Ordine' },
    type: 'unit',
    cost: 1,
    power: 2,
    hp: 1,
    arena: 'space',
    aspects: ['command', 'villainy'],
    traits: ['fighter', 'first order', 'vehicle'],
    keywords: ['raid'],
    text: 'While you control a token unit, this unit gains Raid 1. (It gets +1/+0 while attacking.)',
    printings: [
        { set: 'JTL', number: 81 },
    ],
});
