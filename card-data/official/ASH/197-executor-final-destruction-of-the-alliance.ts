// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 7806b4a7d4e12696
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6139617442',
    title: 'Executor',
    subtitle: 'Final Destruction of the Alliance',
    translatedTitles: { de: 'Exekutor', es: 'Ejecutor' },
    type: 'unit',
    unique: true,
    cost: 8,
    power: 5,
    hp: 12,
    arena: 'space',
    aspects: ['cunning', 'villainy'],
    traits: ['capital ship', 'imperial', 'vehicle'],
    keywords: [],
    text: 'This unit gets +1/+0 for each upgrade on other friendly units.\nWhen Played: Give an Advantage token to each other friendly unit.',
    printings: [
        { set: 'ASH', number: 197 },
    ],
});
