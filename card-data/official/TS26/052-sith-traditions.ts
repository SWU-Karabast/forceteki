// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 06a82db156726978
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1377604550',
    title: 'Sith Traditions',
    translatedTitles: { de: 'Sith-Traditionen', es: 'Tradiciones de los sith', fr: 'Traditions Sith', it: 'Tradizioni Sith' },
    type: 'upgrade',
    cost: 2,
    power: 0,
    hp: 0,
    aspects: ['command', 'villainy'],
    traits: ['learned', 'sith'],
    keywords: [],
    text: 'Attach to a non-Vehicle unit.\nAttached unit gains: “On Attack: Give an Experience token to this unit.” and “When Defeated: Give an Experience token to a friendly unit.”',
    printings: [
        { set: 'TS26', number: 52 },
    ],
});
