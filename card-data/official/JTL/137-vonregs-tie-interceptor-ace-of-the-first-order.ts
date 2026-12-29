// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 1e0d4f217f3f4b90
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2948071304',
    title: 'Vonreg\'s TIE Interceptor',
    subtitle: 'Ace of the First Order',
    translatedTitles: { de: 'Vonregs TIE-Abfangjäger', es: 'Interceptor TIE de Vonreg', fr: 'Intercepteur TIE de Vonreg', it: 'Intercettore TIE di Vonreg' },
    type: 'unit',
    unique: true,
    cost: 3,
    power: 3,
    hp: 4,
    arena: 'space',
    aspects: ['aggression', 'villainy'],
    traits: ['fighter', 'first order', 'vehicle'],
    keywords: ['overwhelm', 'raid'],
    text: 'While this unit has 4 or more power, it gains Overwhelm. (When attacking an enemy unit, deal excess damage to the opponent\'s base.)\nWhile this unit has 6 or more power, it gains Raid 1. (It gets +1/+0 while attacking.)',
    printings: [
        { set: 'JTL', number: 137 },
    ],
});
