// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: cfa4d8055a6720c3
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3987987905',
    title: 'Hardpoint Heavy Blaster',
    translatedTitles: { de: 'Nachgerüsteter Schwerer Blaster', es: 'Afuste de bláster pesado', fr: 'Blaster Lourd Riveté', it: 'Innesto Blaster Pesante' },
    type: 'upgrade',
    cost: 2,
    power: 0,
    hp: 0,
    aspects: ['command'],
    traits: ['modification', 'weapon'],
    keywords: [],
    text: 'Attach to a Vehicle unit.\nAttached unit gains: “On Attack: If this unit isn\'t attacking a base, you may deal 2 damage to a unit in the defending unit\'s arena.”',
    printings: [
        { set: 'SOR', number: 121 },
    ],
});
