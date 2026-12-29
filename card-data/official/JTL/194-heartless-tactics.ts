// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b4fad9ced5e070a6
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2384695376',
    title: 'Heartless Tactics',
    translatedTitles: { de: 'Kaltblütiges Vorgehen', es: 'Tácticas desalmadas', fr: 'Tactiques Cruelles', it: 'Tattiche Senza Cuore' },
    type: 'event',
    cost: 2,
    aspects: ['cunning', 'villainy'],
    traits: ['tactic'],
    keywords: [],
    text: 'Exhaust a unit and give it –2/–0 for this phase. Then, if it has 0 power and isn\'t a leader, you may return it to its owner\'s hand.',
    printings: [
        { set: 'JTL', number: 194 },
    ],
});
