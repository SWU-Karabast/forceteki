// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 1d85aa418a86c5ad
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6779170431',
    title: 'Grand Admiral Sloane',
    subtitle: 'Holding the Empire Together',
    translatedTitles: { de: 'Großadmiral Sloane', es: 'Gran almirante Sloane', fr: 'Grande Amirale Sloane', it: 'Grand\'Ammiragli﻿a Sloane' },
    type: 'leader',
    unique: true,
    cost: 5,
    power: 4,
    hp: 5,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['imperial', 'official'],
    keywords: ['overwhelm', 'sentinel'],
    text: 'Action [Exhaust]: Choose one:\nGive each ground unit Sentinel and Overwhelm for this phase.\nGive each space unit Sentinel and Overwhelm for this phase.',
    deployBox: 'Overwhelm\nEach other friendly unit gains Overwhelm and Sentinel.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'ASH', number: 7 },
    ],
});
