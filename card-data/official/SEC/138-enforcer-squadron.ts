// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f5112e5918409c61
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0343591883',
    title: 'Enforcer Squadron',
    translatedTitles: { de: 'Vollstrecker-Staffel', es: 'Escuadrón de represión', fr: 'Escadron d\'Exécuteurs', it: 'Squadriglia di Sgherri' },
    type: 'unit',
    cost: 4,
    power: 5,
    hp: 3,
    arena: 'space',
    aspects: ['aggression', 'villainy'],
    traits: ['fighter', 'republic', 'vehicle'],
    keywords: ['hidden'],
    text: 'Hidden (This unit can\'t be attacked if it was played this phase.)',
    printings: [
        { set: 'SEC', number: 138 },
    ],
});
