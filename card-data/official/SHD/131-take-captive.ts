// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: c3811f266c9d2b1e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3765912000',
    title: 'Take Captive',
    translatedTitles: { de: 'Gefangennahme', es: 'Tomar prisionero', fr: 'Faire Prisonnier', it: 'Catturato' },
    type: 'event',
    cost: 3,
    aspects: ['command'],
    traits: ['tactic'],
    keywords: [],
    text: 'A friendly unit captures an enemy non-leader unit in the same arena. (Put the captured card facedown under that unit until that unit leaves play.)',
    printings: [
        { set: 'SHD', number: 131 },
        { set: 'TWI', number: 128 },
    ],
});
