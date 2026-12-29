// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: dbdcc1deac506a44
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5084084838',
    title: 'Droideka Security',
    translatedTitles: { de: 'Sicherheits-Droideka', es: 'Droideka de seguridad', fr: 'Droïdeka de Sécurité', it: 'Droideka di Sicurezza' },
    type: 'unit',
    cost: 6,
    power: 4,
    hp: 5,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['droid', 'separatist'],
    keywords: ['exploit', 'sentinel'],
    text: 'Exploit 2 (While playing this card, defeat up to 2 units you control. This card costs 2 resources less for each unit defeated this way.)\nSentinel (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'TWI', number: 37 },
    ],
});
