// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: fbe24702c176ee2f
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3881321989',
    title: 'Grand Admiral Thrawn',
    subtitle: 'Orchestrating His Return',
    translatedTitles: { de: 'Großadmiral Thrawn', es: 'Gran almirante Thrawn', fr: 'Grand Amiral Thrawn', it: 'Grand\'Ammiraglio Thrawn' },
    type: 'unit',
    unique: true,
    cost: 7,
    power: 5,
    hp: 7,
    arena: 'ground',
    aspects: ['aggression', 'command', 'villainy'],
    traits: ['imperial', 'official'],
    keywords: ['support'],
    text: 'Support (When you play this unit, you may attack with another unit. It gains this unit\'s other abilities for this attack.)\nWhen Attack Ends: If the defending unit was defeated, ready this unit.',
    printings: [
        { set: 'ASH', number: 33 },
    ],
});
