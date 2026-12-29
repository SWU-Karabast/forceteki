// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 37a61fe039f72b89
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7325248681',
    title: 'Sabine\'s Masterpiece',
    subtitle: 'Crazy Colorful',
    translatedTitles: { de: 'Sabines Meisterwerk', es: 'Obra maestra de Sabine', fr: 'Chef d\'Œuvre de Sabine', it: 'Capolavoro di Sabine' },
    type: 'unit',
    unique: true,
    cost: 3,
    power: 3,
    hp: 3,
    arena: 'space',
    aspects: ['heroism'],
    traits: ['fighter', 'rebel', 'spectre', 'vehicle'],
    keywords: [],
    text: 'On Attack: If you control a:\nVigilance unit, heal 2 damage from a base.\nCommand unit, give an Experience token to a unit.\nAggression unit, deal 1 damage to a unit or a base.\nCunning unit, exhaust or ready a resource.',
    printings: [
        { set: 'JTL', number: 250 },
    ],
});
