// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 447f28784fd14385
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0662915879',
    title: 'The Daughter',
    subtitle: 'Embodiment of Light',
    translatedTitles: { de: 'Die Tochter', es: 'La Hija', fr: 'La Fille', it: 'Figlia' },
    type: 'unit',
    unique: true,
    cost: 5,
    power: 4,
    hp: 6,
    arena: 'ground',
    aspects: ['heroism'],
    traits: ['force'],
    keywords: [],
    text: 'When damage is dealt to your base: You may use the Force (lose your Force token). If you do, heal 2 damage from your base.',
    printings: [
        { set: 'LOF', number: 252 },
    ],
});
