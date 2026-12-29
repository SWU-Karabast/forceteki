// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 115dfc00f3e614ed
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1519837763',
    title: 'Shuttle ST-149',
    subtitle: 'Under Krennic\'s Authority',
    translatedTitles: { de: 'Raumfähre ST-149', es: 'Lanzadera ST-149', fr: 'Navette ST-149', it: 'Navetta ST-149' },
    type: 'unit',
    unique: true,
    cost: 4,
    power: 3,
    hp: 4,
    arena: 'space',
    aspects: ['villainy'],
    traits: ['imperial', 'transport', 'vehicle'],
    keywords: ['shielded'],
    text: 'Shielded (When you play this unit, give a Shield token to it.)\nWhen Played/When Defeated: You may take control of a token upgrade on a unit and attach it to a different eligible unit.',
    printings: [
        { set: 'JTL', number: 242 },
    ],
});
