// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 6e57511deb31c0e8
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1022691467',
    title: 'Hyena Bomber',
    translatedTitles: { de: 'Hyena-Bomber', es: 'Bombardero clase Hiena', fr: 'Bombardier Hyena', it: 'Bombardiere Hyena' },
    type: 'unit',
    cost: 3,
    power: 2,
    hp: 2,
    arena: 'space',
    aspects: ['aggression'],
    traits: ['droid', 'fighter', 'separatist', 'vehicle'],
    keywords: [],
    text: 'When Played: If you control another Aggression unit, you may deal 2 damage to a ground unit.',
    printings: [
        { set: 'LOF', number: 158 },
    ],
});
