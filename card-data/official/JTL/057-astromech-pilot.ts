// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f47a9681e2297228
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0511138070',
    title: 'Astromech Pilot',
    translatedTitles: { de: 'Astromech-Pilot', es: 'Piloto astromecánico', fr: 'Pilote Astromech', it: 'Pilota Astromeccanico' },
    type: 'unit',
    cost: 1,
    power: 1,
    hp: 3,
    arena: 'ground',
    aspects: ['vigilance'],
    traits: ['droid', 'pilot'],
    keywords: ['piloting'],
    pilotText: 'Piloting [2 resources Vigilance] (You may play this as an upgrade on a friendly Vehicle without a Pilot.)\nWhen played as an upgrade: You may heal 2 damage from a unit.',
    printings: [
        { set: 'JTL', number: 57 },
    ],
});
