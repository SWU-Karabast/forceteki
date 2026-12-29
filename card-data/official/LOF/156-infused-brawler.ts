// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: ca9d9aa9a84748a8
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5390030381',
    title: 'Infused Brawler',
    translatedTitles: { de: 'Machterfüllter Kämpfer', es: 'Luchador imbuido', fr: 'Combattant Endoctriné', it: 'Lottatore Infuso' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 2,
    arena: 'ground',
    aspects: ['aggression'],
    traits: ['force', 'night'],
    keywords: [],
    text: 'When Played: You may use the Force (lose your Force token). If you do, give 2 Experience tokens to this unit.\nWhen Attack Ends: Defeat an Experience token on this unit.',
    printings: [
        { set: 'LOF', number: 156 },
    ],
});
