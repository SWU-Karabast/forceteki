// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 72db32d54afe8ca9
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7937866555',
    title: 'Jabba the Hutt',
    subtitle: 'Wonderful Human Being',
    translatedTitles: { de: 'Jabba der Hutte', es: 'Jabba el Hutt', fr: 'Jabba le Hutt' },
    type: 'leader',
    unique: true,
    cost: 5,
    power: 2,
    hp: 8,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['hutt', 'underworld'],
    keywords: [],
    text: 'Action [1 resource, Exhaust]: A friendly damaged unit deals 1 damage to an enemy unit. If the friendly unit has 3 or more damage on it, it deals 2 damage instead.',
    deployBox: 'When another friendly unit is dealt damage and survives: You may have that unit deal that much damage to an enemy unit. Use this ability only once each round.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'SEC', number: 2 },
    ],
});
