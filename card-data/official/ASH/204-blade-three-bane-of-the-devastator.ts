// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 359924611176df35
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7634552408',
    title: 'Blade Three',
    subtitle: 'Bane of the Devastator',
    translatedTitles: { de: 'Blade Drei', es: 'Espada Tres', fr: 'Blade Trois', it: 'Blade Tre' },
    type: 'unit',
    unique: true,
    cost: 3,
    power: 2,
    hp: 4,
    arena: 'space',
    aspects: ['cunning', 'heroism'],
    traits: ['fighter', 'rebel', 'vehicle'],
    keywords: [],
    text: 'When your base is dealt damage: Give an Advantage token to this unit.',
    printings: [
        { set: 'ASH', number: 204 },
    ],
});
