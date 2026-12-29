// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: a315b354a2c00020
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4446525648',
    title: 'Diplomatic Immunity',
    translatedTitles: { de: 'Diplomatische Immunität', es: 'Inmunidad diplomática', fr: 'Immunité Diplomatique', it: 'Immunità Diplomatica' },
    type: 'upgrade',
    cost: 2,
    power: 0,
    hp: 0,
    aspects: ['heroism', 'vigilance'],
    traits: ['law'],
    keywords: [],
    text: 'Attached unit gains: "On Defense: You may disclose Vigilance Vigilance Heroism Heroism (reveal cards from your hand with these aspect icons among them). If you do, the attacker gets –2/–0 for this attack."',
    printings: [
        { set: 'SEC', number: 52 },
    ],
});
