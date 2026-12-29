// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 4b59a471a64e2f36
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7360227381',
    title: 'Unsanctioned Patrol',
    translatedTitles: { de: 'Illegale Patrouille', es: 'Patrulla no autorizada', fr: 'Patrouille Non Autorisée', it: 'Pattuglia Non Autorizzata' },
    type: 'unit',
    cost: 4,
    power: 4,
    hp: 4,
    arena: 'space',
    aspects: ['cunning'],
    traits: ['fighter', 'resistance', 'vehicle'],
    keywords: ['saboteur', 'support'],
    text: 'Support (When you play this unit, you may attack with another unit. It gains this unit\'s other abilities for this attack.)\nSaboteur (When this unit attacks, ignore Sentinel and defeat the defender\'s Shields.)',
    printings: [
        { set: 'ASH', number: 222 },
    ],
});
