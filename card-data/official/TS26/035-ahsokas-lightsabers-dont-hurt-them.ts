// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 1a90ef07fc998312
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6723800914',
    title: 'Ahsoka\'s Lightsabers',
    subtitle: 'Don\'t Hurt Them',
    translatedTitles: { de: 'Ahsokas Lichtschwerter', es: 'Sables de luz de Ahsoka', fr: 'Sabres Laser d\'Ahsoka', it: 'Spade Laser di Ahsoka' },
    type: 'upgrade',
    unique: true,
    cost: 4,
    power: 0,
    hp: 0,
    aspects: ['cunning', 'heroism', 'vigilance'],
    traits: ['item', 'lightsaber', 'weapon'],
    keywords: [],
    text: 'Attach to a non-Vehicle unit.\nAttached unit gains: “On Attack/When Defeated: You may give a Shield token to an enemy unit. If you do, the next event you play this phase costs 2 resources less.”',
    printings: [
        { set: 'TS26', number: 35 },
    ],
});
