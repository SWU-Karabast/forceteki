// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b35f7377b598d54a
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6775521270',
    title: 'Inspiring Mentor',
    translatedTitles: { de: 'Inspirierender Mentor', es: 'Mentor ejemplar', fr: 'Mentor Inspirant', it: 'Mentore Illuminante' },
    type: 'upgrade',
    cost: 2,
    power: 0,
    hp: 0,
    aspects: ['command', 'heroism'],
    traits: ['innate'],
    keywords: [],
    text: 'Attach to a non-Vehicle unit.\nAttached unit gains, “On Attack/When Defeated: Give an Experience token to another friendly unit.”',
    printings: [
        { set: 'SHD', number: 104 },
        { set: 'IC27', number: 85 },
    ],
});
