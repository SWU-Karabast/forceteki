// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: ec202728a0c15970
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0587196584',
    title: 'Independent Smuggler',
    translatedTitles: { de: 'Unabhängiger Schmuggler', es: 'Contrabandista independiente', fr: 'Contrebandier Indépendant', it: 'Contrabbandiere Indipendente' },
    type: 'unit',
    cost: 1,
    power: 1,
    hp: 1,
    arena: 'ground',
    aspects: ['cunning'],
    traits: ['pilot', 'underworld'],
    keywords: ['piloting', 'raid'],
    text: 'Raid 1 (This unit gets +1/+0 while attacking.)',
    pilotText: 'Piloting [1 resource Cunning] (You may play this as an upgrade on a friendly Vehicle without a Pilot.)\nAttached unit gains Raid 1.',
    printings: [
        { set: 'JTL', number: 211 },
    ],
});
