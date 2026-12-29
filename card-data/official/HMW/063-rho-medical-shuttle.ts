// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 61f4a0a2079cf0d0
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0071409385',
    title: 'Rho Medical Shuttle',
    translatedTitles: { de: 'Rho-Lazarettfähre', es: 'Lanzadera médica clase Rho', fr: 'Navette Médicale Rho', it: 'Navetta Medica Rho' },
    type: 'unit',
    cost: 3,
    power: 3,
    hp: 3,
    arena: 'space',
    aspects: ['vigilance', 'villainy'],
    traits: ['imperial', 'transport', 'vehicle'],
    keywords: [],
    text: 'When Played/On Attack: You may heal 1 damage from another unit or base.',
    printings: [
        { set: 'HMW', number: 63 },
    ],
});
