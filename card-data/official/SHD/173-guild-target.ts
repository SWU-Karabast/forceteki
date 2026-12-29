// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 6fd296243bb51346
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2740761445',
    title: 'Guild Target',
    translatedTitles: { de: 'Im Visier der Gilde', es: 'Objetivo del gremio', fr: 'Cible de la Guilde', it: 'Bersaglio della Gilda' },
    type: 'upgrade',
    cost: 0,
    power: 0,
    hp: 0,
    aspects: ['aggression'],
    traits: ['bounty', 'condition'],
    keywords: ['bounty'],
    text: 'Attached unit gains: “Bounty — You may deal 2 damage to a base. If this unit is Cunning, deal 3 damage instead.” (When this unit is defeated or captured, its opponent collects its bounty.)',
    printings: [
        { set: 'SHD', number: 173 },
    ],
});
