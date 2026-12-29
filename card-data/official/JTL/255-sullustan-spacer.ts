// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: d0fdf041a1d418a0
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4164902248',
    title: 'Sullustan Spacer',
    translatedTitles: { de: 'Sullustanischer Raumfahrer', es: 'Piloto espacial sullustano', fr: 'Astropilote Sullustéen', it: 'Navigante Sullustano' },
    type: 'unit',
    cost: 1,
    power: 1,
    hp: 1,
    arena: 'ground',
    aspects: [],
    traits: ['fringe', 'pilot'],
    keywords: ['piloting'],
    pilotText: 'Piloting [1 resource] (You may play this as an upgrade on a friendly Vehicle without a Pilot.)',
    printings: [
        { set: 'JTL', number: 255 },
    ],
});
