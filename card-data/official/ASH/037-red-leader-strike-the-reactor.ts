// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 02e0133b4e12f8f0
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0770708432',
    title: 'Red Leader',
    subtitle: 'Strike the Reactor',
    translatedTitles: { de: 'Rot Eins', es: 'Jefe Rojo', it: 'Capo Rosso' },
    type: 'unit',
    unique: true,
    cost: 7,
    power: 6,
    hp: 6,
    arena: 'space',
    aspects: ['command', 'cunning', 'heroism'],
    traits: ['fighter', 'rebel', 'vehicle'],
    keywords: ['support'],
    text: 'Support (When you play this unit, you may attack with another unit. It gains this unit\'s other abilities for this attack.)\nThis unit may attack units in either arena.',
    printings: [
        { set: 'ASH', number: 37 },
    ],
});
