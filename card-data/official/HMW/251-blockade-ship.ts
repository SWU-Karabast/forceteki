// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 5afadebe9a89a9ca
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8431210052',
    title: 'Blockade Ship',
    type: 'unit',
    cost: 8,
    power: 5,
    hp: 8,
    arena: 'space',
    aspects: ['villainy'],
    traits: ['capital ship', 'separatist', 'vehicle'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)\nEnemy ground units get –1/–0 while attacking.',
    printings: [
        { set: 'HMW', number: 251 },
    ],
});
