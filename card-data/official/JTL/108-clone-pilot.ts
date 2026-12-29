// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 5cf65aed1ccebc16
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3261127126',
    title: 'Clone Pilot',
    translatedTitles: { de: 'Klon-Pilot', es: 'Piloto clon', fr: 'Pilote Clone', it: 'Clone Pilota' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 2,
    arena: 'ground',
    aspects: ['command'],
    traits: ['clone', 'pilot', 'republic'],
    keywords: ['piloting'],
    pilotText: 'Piloting [2 resources Command] (You may play this as an upgrade on a friendly Vehicle without a Pilot.)',
    printings: [
        { set: 'JTL', number: 108 },
    ],
});
