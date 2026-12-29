// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 9a923c5f5008931f
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2221908324',
    title: 'The Elite Squad',
    subtitle: 'Neutralizing Insurgents',
    translatedTitles: { de: 'Der Elitetrupp', es: 'La Escuadra de Élite', fr: 'L\'Escouade d\'Élite', it: 'Squadra d\'Elite' },
    type: 'unit',
    unique: true,
    cost: 8,
    power: 6,
    hp: 8,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['imperial', 'trooper'],
    keywords: ['grit'],
    text: 'Grit\nWhen Played/When damage is dealt to this unit: You may deal 2 damage to another Cunning (unique) unit.',
    printings: [
        { set: 'SEC', number: 143 },
    ],
});
