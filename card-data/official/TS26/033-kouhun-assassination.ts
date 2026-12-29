// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: fe77d00e6f014991
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6353405903',
    title: 'Kouhun Assassination',
    translatedTitles: { de: 'Kouhun-Attentat', es: 'Asesinato con kouhun', fr: 'Assassinat par Kouhun', it: 'Assassinio con i Kouhun' },
    type: 'event',
    cost: 3,
    aspects: ['cunning', 'vigilance', 'villainy'],
    traits: ['gambit'],
    keywords: [],
    text: 'An opponent (of your choice) may discard a card from their hand. If they do, give a non-Vehicle unit –8/–8 for this phase.',
    printings: [
        { set: 'TS26', number: 33 },
    ],
});
