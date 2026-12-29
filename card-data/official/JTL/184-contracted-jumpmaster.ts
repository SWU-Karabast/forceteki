// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: c9d676a8dea8c167
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9014161111',
    title: 'Contracted Jumpmaster',
    translatedTitles: { de: 'Gecharterter Jumpmaster', es: 'Saltador Maestro contratado', fr: 'Jumpmaster Sous Contrat', it: 'Jumpmaster a Contratto' },
    type: 'unit',
    cost: 3,
    power: 2,
    hp: 4,
    arena: 'space',
    aspects: ['cunning', 'villainy'],
    traits: ['transport', 'underworld', 'vehicle'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'JTL', number: 184 },
    ],
});
