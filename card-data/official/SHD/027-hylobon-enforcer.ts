// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 53d6270f514383b6
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6878039039',
    title: 'Hylobon Enforcer',
    translatedTitles: { de: 'Hylobonischer Vollstrecker', es: 'Sicario hylobon', fr: 'Exécuteur Hylobon', it: 'Sgherro Hylobon' },
    type: 'unit',
    cost: 1,
    power: 1,
    hp: 4,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['underworld'],
    keywords: ['bounty', 'grit'],
    text: 'Grit (This unit gets +1/+0 for each damage on it.)\nBounty — Draw a card. (When this unit is defeated or captured, your opponent collects its bounty.)',
    printings: [
        { set: 'SHD', number: 27 },
    ],
});
