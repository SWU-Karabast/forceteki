// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 6946bb586cb264e0
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9325516009',
    title: 'Bacta Tank',
    translatedTitles: { de: 'Bacta-Tank', es: 'Tanque de bacta', fr: 'Cuve à Bacta', it: 'Vasca di Bacta' },
    type: 'upgrade',
    cost: 1,
    power: 0,
    hp: 0,
    aspects: ['command', 'vigilance'],
    traits: ['fortification'],
    keywords: ['fortify'],
    text: 'Fortify\nWhen Played: Heal up to 3 damage from a non‑Vehicle unit.\nAction [defeat this upgrade]: Put a non‑Vehicle unit from your discard pile on top of your deck.',
    printings: [
        { set: 'HMW', number: 37 },
    ],
});
