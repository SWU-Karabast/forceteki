// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 683d4fae0b56722e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3420865217',
    title: 'Daughter of Dathomir',
    translatedTitles: { de: 'Tochter Dathomirs', es: 'Hija de Dathomir', fr: 'Fille de Dathomir', it: 'Figlia di Dathomir' },
    type: 'unit',
    cost: 4,
    power: 3,
    hp: 5,
    arena: 'ground',
    aspects: ['vigilance'],
    traits: ['force', 'night'],
    keywords: ['restore'],
    text: 'While this unit is undamaged, it gains Restore 2. (When this unit attacks, heal 2 damage from your base.)',
    printings: [
        { set: 'TWI', number: 62 },
    ],
});
