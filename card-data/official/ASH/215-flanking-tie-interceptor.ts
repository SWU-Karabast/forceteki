// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 93678254cdc96b25
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8239713162',
    title: 'Flanking TIE Interceptor',
    translatedTitles: { de: 'Flankierender TIE-Abfangjäger', es: 'Interceptor TIE flanqueador', fr: 'Intercepteur TIE de Flanc', it: 'Intercettore TIE Fiancheggiatore' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 2,
    arena: 'space',
    aspects: ['cunning'],
    traits: ['fighter', 'imperial', 'vehicle'],
    keywords: ['support'],
    text: 'Support (When you play this unit, you may attack with another unit. It gains this unit\'s other abilities for this attack.)',
    printings: [
        { set: 'ASH', number: 215 },
    ],
});
