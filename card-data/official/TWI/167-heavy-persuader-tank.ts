// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: ad612936941a6f56
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4210027426',
    title: 'Heavy Persuader Tank',
    translatedTitles: { de: 'Schwerer Persuader-Panzer', es: 'Tanque pesado clase Persuasor', fr: 'Tank Lourd Persuader', it: 'Carro Pesante Persuader' },
    type: 'unit',
    cost: 7,
    power: 6,
    hp: 5,
    arena: 'ground',
    aspects: ['aggression'],
    traits: ['droid', 'separatist', 'tank', 'vehicle'],
    keywords: ['exploit'],
    text: 'Exploit 2 (While playing this card, defeat up to 2 units you control. This card costs 2 resources less for each unit defeated this way.)\nWhen Played: You may deal 2 damage to a ground unit.',
    printings: [
        { set: 'TWI', number: 167 },
    ],
});
