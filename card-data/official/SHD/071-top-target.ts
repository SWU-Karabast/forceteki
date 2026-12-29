// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 344ee63e360fec7f
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4282425335',
    title: 'Top Target',
    translatedTitles: { de: 'Ziel Nummer eins', es: 'Objetivo valioso', fr: 'Cible Prioritaire', it: 'Bersaglio Prioritario' },
    type: 'upgrade',
    cost: 1,
    power: 0,
    hp: 0,
    aspects: ['vigilance'],
    traits: ['bounty', 'condition'],
    keywords: ['bounty'],
    text: 'Attached unit gains: “Bounty — Heal 4 damage from a unit or base. If this unit is Cunning, heal 6 damage instead.” (After this unit is defeated or captured, its opponent collects its bounty.)',
    printings: [
        { set: 'SHD', number: 71 },
    ],
});
