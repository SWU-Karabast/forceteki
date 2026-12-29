// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 2d89f1bdc2d12ddb
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9338356823',
    title: 'Dorsal Turret',
    translatedTitles: { de: 'Dorsaler Geschützturm', es: 'Torreta dorsal', fr: 'Tourelle Dorsale', it: 'Torretta Dorsale' },
    type: 'upgrade',
    cost: 1,
    power: 0,
    hp: 0,
    aspects: ['command'],
    traits: ['modification', 'weapon'],
    keywords: [],
    text: 'Attach to a Vehicle unit.\nAttached unit gains: “When this unit deals combat damage to a unit while attacking: Defeat that unit.”',
    printings: [
        { set: 'JTL', number: 120 },
    ],
});
