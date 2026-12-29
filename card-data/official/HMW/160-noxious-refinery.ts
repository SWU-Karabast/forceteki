// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: cb794722bca565c1
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8389246625',
    title: 'Noxious Refinery',
    translatedTitles: { de: 'Giftige Raffinerie', es: 'Refinería tóxica', fr: 'Raffinerie Polluante', it: 'Raffineria Malsana' },
    type: 'upgrade',
    cost: 4,
    power: 0,
    hp: 0,
    aspects: ['aggression', 'villainy'],
    traits: ['fortification'],
    keywords: ['fortify'],
    text: 'Fortify (Attach this to your base, not a unit.)\nAttached base gains: “When the regroup phase starts: Reveal the top card of your deck. If it\'s Aggression, deal 1 damage to an enemy unit.”',
    printings: [
        { set: 'HMW', number: 160 },
    ],
});
