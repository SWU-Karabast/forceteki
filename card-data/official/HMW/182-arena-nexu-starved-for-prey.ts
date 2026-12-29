// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 3679c286edcfb9ae
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8117759033',
    title: 'Arena Nexu',
    subtitle: 'Starved for Prey',
    translatedTitles: { de: 'Nexu in der Arena', es: 'Nexu del coliseo', fr: 'Nexu de l\'Arène', it: 'Nexu dell\'Arena' },
    type: 'unit',
    unique: true,
    cost: 4,
    power: 2,
    hp: 6,
    arena: 'ground',
    aspects: ['aggression'],
    traits: ['creature'],
    keywords: ['grit'],
    text: 'Grit\nOn Attack: You may deal 3 damage to a friendly Creature unit (including this one) and ready this unit. Use this ability only once each round.',
    printings: [
        { set: 'HMW', number: 182 },
    ],
});
