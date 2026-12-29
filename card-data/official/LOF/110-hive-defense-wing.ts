// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 93ba2b852065a98b
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9023764122',
    title: 'Hive Defense Wing',
    translatedTitles: { de: 'Abwehrgeschwader der Stockkolonie', es: 'Naves de defensa de la colmena', fr: 'Vol Défensif de la Ruche', it: 'Ala Difensiva dell\'Alveare' },
    type: 'unit',
    cost: 3,
    power: 2,
    hp: 4,
    arena: 'space',
    aspects: ['command'],
    traits: ['fighter', 'separatist', 'vehicle'],
    keywords: ['restore'],
    text: 'Restore 1 (When this unit attacks, heal 1 damage from your base.)',
    printings: [
        { set: 'LOF', number: 110 },
    ],
});
