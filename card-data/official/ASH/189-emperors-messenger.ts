// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: e7a6e5ca7520c600
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6725068449',
    title: 'Emperor\'s Messenger',
    translatedTitles: { de: 'Gesandter des Imperators', es: 'Emisario del Emperador', fr: 'Messager de l\'Empereur', it: 'Messaggero dell\'Imperatore' },
    type: 'unit',
    cost: 1,
    power: 0,
    hp: 3,
    arena: 'ground',
    aspects: ['cunning', 'villainy'],
    traits: ['droid', 'imperial'],
    keywords: ['support'],
    text: 'Support (When you play this unit, you may attack with another unit. It gains this unit\'s other abilities for this attack.)\nOn Attack: Ready a resource.',
    printings: [
        { set: 'ASH', number: 189 },
    ],
});
