// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 078047b2e604094e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5738033724',
    title: 'Boba Fett\'s Armor',
    translatedTitles: { de: 'Boba Fetts Rüstung', es: 'Armadura de Boba Fett', fr: 'Armure de Boba Fett', it: 'Armatura di Boba Fett' },
    type: 'upgrade',
    unique: true,
    cost: 2,
    power: 0,
    hp: 0,
    aspects: ['cunning'],
    traits: ['armor', 'item'],
    keywords: [],
    text: 'Attach to a non-Vehicle unit.\nIf attached unit is Boba Fett and damage would be dealt to him, prevent 2 of that damage.',
    printings: [
        { set: 'SHD', number: 224 },
    ],
});
