// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f968e1927936733e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4966696528',
    title: 'Stolen Starpath Unit',
    translatedTitles: { de: 'Gestohlene Starpath-Einheit', es: 'Unidad Vía Estelar robada', fr: 'Module Starpath Volé', it: 'Unità Starpath Rubata' },
    type: 'upgrade',
    cost: 1,
    power: 0,
    hp: 0,
    aspects: ['cunning', 'heroism'],
    traits: ['item', 'modification'],
    keywords: [],
    text: 'Attached unit gains: “On Attack: Name a card. The defending player reveals their hand. For each card in their hand with that name, create a Spy token.”',
    printings: [
        { set: 'SEC', number: 210 },
    ],
});
