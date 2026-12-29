// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 58106da3ced79bbf
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6332346890',
    title: 'Omicron Strike Craft',
    translatedTitles: { de: 'Omikron-Angriffsshuttle', es: 'Nave de ataque clase Ómicron', fr: 'Navette d\'Attaque Omicron', it: 'Navetta d\'Assalto Omicron' },
    type: 'unit',
    cost: 3,
    power: 2,
    hp: 3,
    arena: 'space',
    aspects: ['vigilance'],
    traits: ['republic', 'transport', 'vehicle'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'JTL', number: 64 },
    ],
});
