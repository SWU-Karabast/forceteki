// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 450412d4e51dd28e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8930110877',
    title: 'Hopeful Volunteer',
    translatedTitles: { de: 'Hoffnungsvoller Freiwilliger', es: 'Voluntario esperanzado', fr: 'Volontaire Optimiste', it: 'Volontario Speranzoso' },
    type: 'unit',
    cost: 2,
    power: 1,
    hp: 3,
    arena: 'ground',
    aspects: ['heroism'],
    traits: ['pilot', 'rebel'],
    keywords: ['piloting'],
    pilotText: 'Piloting [2 resources Heroism] (You may play this as an upgrade on a friendly Vehicle without a Pilot.)',
    printings: [
        { set: 'JTL', number: 246 },
    ],
});
