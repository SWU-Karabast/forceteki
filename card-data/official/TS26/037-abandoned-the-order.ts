// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 77e9c342ed03ae3a
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8767791219',
    title: 'Abandoned the Order',
    translatedTitles: { de: 'Den Orden verlassen', es: 'Fuera de la Orden', fr: 'Quitter l\'Ordre', it: 'Abbandonare l\'Ordine' },
    type: 'upgrade',
    cost: 4,
    power: 0,
    hp: 0,
    aspects: ['cunning', 'vigilance'],
    traits: ['learned'],
    keywords: ['restore'],
    text: 'Attached unit loses the Jedi trait and gains Restore 1.\nWhen Played: You may return a non-leader unit to its owner\'s hand.',
    printings: [
        { set: 'TS26', number: 37 },
    ],
});
