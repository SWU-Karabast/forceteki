// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 2baf94232c443c01
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4533738134',
    title: 'Keeper of Skara Nal',
    subtitle: 'Awoken',
    translatedTitles: { de: 'Hüter von Skara Nal', es: 'Guardián de Skara Nal', fr: 'Gardien de Skara Nal', it: 'Custode di Skara Nal' },
    type: 'unit',
    unique: true,
    cost: 6,
    power: 5,
    hp: 8,
    arena: 'ground',
    aspects: ['aggression', 'vigilance'],
    traits: ['droid', 'vehicle', 'walker'],
    keywords: ['overwhelm', 'restore'],
    text: 'Restore 2\nOn Attack: You may discard 2 cards named Keeper of Skara Nal from your hand. If you do, this unit gets +15/+0 and gains Overwhelm for this attack.',
    printings: [
        { set: 'HMW', number: 41 },
    ],
});
