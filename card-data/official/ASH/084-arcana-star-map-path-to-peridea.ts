// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 64578c9e03fa7a92
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2674341776',
    title: 'Arcana Star Map',
    subtitle: 'Path to Peridea',
    translatedTitles: { de: 'Arcana-Sternenkarte', es: 'Mapa estelar de Arcana', fr: 'Carte Stellaire des Arcanes', it: 'Mappa Stellare di Arcana' },
    type: 'upgrade',
    unique: true,
    cost: 1,
    power: 0,
    hp: 0,
    aspects: ['vigilance'],
    traits: ['item'],
    keywords: [],
    text: 'Attached unit gains: “If you would search a number of cards from your deck, search twice that number of cards instead.”',
    printings: [
        { set: 'ASH', number: 84 },
    ],
});
