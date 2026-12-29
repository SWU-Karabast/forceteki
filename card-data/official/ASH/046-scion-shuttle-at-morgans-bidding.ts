// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 94c9ce8cd4b22040
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8573360332',
    title: 'Scion Shuttle',
    subtitle: 'At Morgan\'s Bidding',
    translatedTitles: { de: 'Scion-Shuttle', es: 'Lanzadera Vástago', fr: 'Navette Scion', it: 'Navetta Scion' },
    type: 'unit',
    unique: true,
    cost: 2,
    power: 1,
    hp: 3,
    arena: 'space',
    aspects: ['vigilance', 'villainy'],
    traits: ['imperial', 'transport', 'vehicle'],
    keywords: ['support'],
    text: 'Support (When you play this unit, you may attack with another unit. It gains this unit\'s other abilities for this attack.)\nWhile this unit is attacking, the defending unit gets –1/–1.',
    printings: [
        { set: 'ASH', number: 46 },
    ],
});
