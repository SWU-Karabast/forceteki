// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 2e26ecedd1c30118
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6648978613',
    title: 'Fett\'s Firespray',
    subtitle: 'Feared Silhouette',
    translatedTitles: { de: 'Fetts Firespray', es: 'Firespray de Fett', fr: 'Firespray de Fett', it: 'Firespray di Fett' },
    type: 'unit',
    unique: true,
    cost: 4,
    power: 4,
    hp: 4,
    arena: 'space',
    aspects: ['villainy'],
    traits: ['transport', 'underworld', 'vehicle'],
    keywords: [],
    text: 'When Played/On Attack: Deal 1 indirect damage to a player. If you control Boba Fett (as a unit, upgrade, or leader), deal 2 indirect damage instead. (They assign unpreventable damage among their base and units.)',
    printings: [
        { set: 'JTL', number: 240 },
    ],
});
