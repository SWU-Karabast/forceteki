// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 8d8172858a942e56
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2633842896',
    title: 'Biggs Darklighter',
    subtitle: 'They\'ll Never Stop Us',
    type: 'unit',
    unique: true,
    cost: 3,
    power: 3,
    hp: 4,
    arena: 'ground',
    aspects: ['aggression', 'heroism'],
    traits: ['pilot', 'rebel'],
    keywords: ['grit', 'overwhelm', 'piloting'],
    pilotText: 'Piloting [1 resource Aggression Heroism] (You may play this as an upgrade on a friendly Vehicle without a Pilot.)\nIf attached unit is a Fighter, it gains Overwhelm.\nIf attached unit is a Transport, it gets +0/+1.\nIf attached unit is a Speeder, it gains Grit.',
    printings: [
        { set: 'JTL', number: 150 },
    ],
});
