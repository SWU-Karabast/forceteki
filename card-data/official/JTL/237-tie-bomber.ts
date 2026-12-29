// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 60c5bbcbf9dd5a5d
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3504944818',
    title: 'TIE Bomber',
    translatedTitles: { de: 'TIE-Bomber', es: 'Bombardero TIE', fr: 'Bombardier TIE', it: 'Bombardiere TIE' },
    type: 'unit',
    cost: 2,
    power: 0,
    hp: 4,
    arena: 'space',
    aspects: ['villainy'],
    traits: ['fighter', 'imperial', 'vehicle'],
    keywords: [],
    text: 'On Attack: Deal 3 indirect damage to the defending player. (They assign 3 unpreventable damage among their base and units.)',
    printings: [
        { set: 'JTL', number: 237 },
    ],
});
