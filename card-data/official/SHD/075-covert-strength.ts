// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 5b4fd0148968e769
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8645125292',
    title: 'Covert Strength',
    translatedTitles: { de: 'Verborgene Stärke', es: 'Fuerza encubierta', fr: 'Force Dissimulée', it: 'Forza Nascosta' },
    type: 'event',
    cost: 1,
    aspects: ['vigilance'],
    traits: ['tactic'],
    keywords: ['smuggle'],
    text: 'Heal 2 damage from a unit and give an Experience token to it.\nSmuggle [3 resources Vigilance] (If this card is a resource, you may play it for its smuggle cost. Replace it with the top card of your deck.)',
    printings: [
        { set: 'SHD', number: 75 },
    ],
});
