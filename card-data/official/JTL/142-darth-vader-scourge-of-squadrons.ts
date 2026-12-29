// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: c87bdf5f58f853ae
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6079255999',
    title: 'Darth Vader',
    subtitle: 'Scourge of Squadrons',
    translatedTitles: { fr: 'Dark Vador' },
    type: 'unit',
    unique: true,
    cost: 6,
    power: 7,
    hp: 7,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['force', 'imperial', 'pilot', 'sith'],
    keywords: ['piloting'],
    pilotText: 'Piloting [3 resources Aggression Villainy]\nAttached unit gains: “On Attack: You may deal 1 damage to a unit. If a unit is defeated this way, you may deal 1 damage to a unit or base.”',
    printings: [
        { set: 'JTL', number: 142 },
    ],
});
