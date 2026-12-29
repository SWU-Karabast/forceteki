// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 975bd335c3098ec0
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1747533523',
    title: 'Village Protectors',
    translatedTitles: { de: 'Dorfmiliz', es: 'Protectores de la aldea', fr: 'Protecteurs du Village', it: 'Protettori del Villaggio' },
    type: 'unit',
    cost: 3,
    power: 2,
    hp: 2,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['fringe'],
    keywords: ['sentinel', 'shielded'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)\nShielded (When you play this unit, give a Shield token to it.)',
    printings: [
        { set: 'SHD', number: 43 },
    ],
});
