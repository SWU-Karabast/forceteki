// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 36222c322c0d931a
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1036605983',
    title: 'Rogue-class Starfighter',
    translatedTitles: { de: 'Sternenjäger der Renegat-Klasse', es: 'Caza estelar clase Pícaro', fr: 'Chasseur de Classe Rogue', it: 'Astrocaccia Rogue' },
    type: 'unit',
    cost: 4,
    power: 4,
    hp: 3,
    arena: 'space',
    aspects: ['villainy'],
    traits: ['fighter', 'separatist', 'vehicle'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'JTL', number: 241 },
        { set: 'IC27', number: 181 },
    ],
});
