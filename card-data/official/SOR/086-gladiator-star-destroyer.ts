// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: a68349be43d4029e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8294130780',
    title: 'Gladiator Star Destroyer',
    translatedTitles: { de: 'Gladiator-Sternenzerstörer', es: 'Destructor estelar clase Gladiador', fr: 'Destroyer Stellaire Gladiator', it: 'Star Destroyer Gladiator' },
    type: 'unit',
    cost: 6,
    power: 5,
    hp: 6,
    arena: 'space',
    aspects: ['command', 'villainy'],
    traits: ['capital ship', 'imperial', 'vehicle'],
    keywords: ['sentinel'],
    text: 'When Played: Give a unit Sentinel for this phase. (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'SOR', number: 86 },
    ],
});
