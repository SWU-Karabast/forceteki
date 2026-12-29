// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 173d826482eeb132
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4615709188',
    title: 'Attack From All Sides',
    translatedTitles: { de: 'Von allen Seiten angreifen', es: 'Atacar por todos los flancos', fr: 'Attaquer de Tous les Côtés', it: 'Attacco da Ogni Lato' },
    type: 'event',
    cost: 3,
    aspects: ['aggression'],
    traits: ['tactic'],
    keywords: [],
    text: 'Deal 3 damage to a unit. If there are 4 or more different aspects among friendly units, you may deal 5 damage to that unit instead.',
    printings: [
        { set: 'LAW', number: 207 },
    ],
});
