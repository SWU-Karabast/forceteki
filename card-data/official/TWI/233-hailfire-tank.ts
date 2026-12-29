// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f6a15450f6c7f0ae
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6772128891',
    title: 'Hailfire Tank',
    translatedTitles: { de: 'Feuerregen-Panzer', es: 'Tanque de fuego rápido', fr: 'Tank Hailfire', it: 'Carro Hailfire' },
    type: 'unit',
    cost: 8,
    power: 7,
    hp: 6,
    arena: 'ground',
    aspects: ['villainy'],
    traits: ['droid', 'separatist', 'tank', 'vehicle'],
    keywords: ['exploit'],
    text: 'Exploit 2 (While playing this card, defeat up to 2 units you control. This card costs 2 resources less for each unit defeated this way.)',
    printings: [
        { set: 'TWI', number: 233 },
    ],
});
