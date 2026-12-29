// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 3f9a245ef3ed53d2
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7969469465',
    title: 'Outland Protector',
    translatedTitles: { de: 'Outland-Beschützer', es: 'TIE Forastero protector', fr: 'TIE Outland Protecteur', it: 'Outland TIE Protettore' },
    type: 'unit',
    cost: 1,
    power: 1,
    hp: 2,
    arena: 'space',
    aspects: ['command'],
    traits: ['fighter', 'imperial', 'vehicle'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'ASH', number: 117 },
    ],
});
