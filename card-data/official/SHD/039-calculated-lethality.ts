// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 381e414831061b64
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0302968596',
    title: 'Calculated Lethality',
    translatedTitles: { de: 'Tödliche Berechnung', es: 'Letalidad calculada', fr: 'Létalité Calculée', it: 'Letalità Calcolata' },
    type: 'event',
    cost: 4,
    aspects: ['vigilance', 'villainy'],
    traits: ['tactic'],
    keywords: [],
    text: 'Defeat a non-leader unit that costs 3 or less. For each upgrade that was on that unit, give an Experience token to a friendly unit.',
    printings: [
        { set: 'SHD', number: 39 },
    ],
});
