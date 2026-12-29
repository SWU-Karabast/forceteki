// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: c4ec7ef81fea34dc
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9390678157',
    title: 'The Twins',
    subtitle: 'We Don\'t Want War',
    translatedTitles: { de: 'Die Zwillinge', es: 'Los mellizos', fr: 'Les Jumeaux', it: 'Gemelli' },
    type: 'unit',
    unique: true,
    cost: 4,
    power: 2,
    hp: 7,
    arena: 'ground',
    aspects: ['command'],
    traits: ['hutt', 'underworld'],
    keywords: ['sentinel'],
    text: 'When Played/On Attack: You may give another friendly unit Sentinel for this phase.\nWhen another friendly unit is defeated: Heal 1 damage from your base.',
    printings: [
        { set: 'ASH', number: 127 },
    ],
});
