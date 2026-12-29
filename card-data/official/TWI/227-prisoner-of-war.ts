// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 5f86377aad7418a5
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3799780905',
    title: 'Prisoner of War',
    translatedTitles: { de: 'Kriegsgefangene machen', es: 'Prisionero de guerra', fr: 'Prisonnier de Guerre', it: 'Prigioniero di Guerra' },
    type: 'event',
    cost: 4,
    aspects: ['cunning'],
    traits: ['tactic'],
    keywords: [],
    text: 'A friendly unit captures an enemy non-leader, non-Vehicle unit. If the enemy unit costs less than the friendly unit, create 2 Battle Droid tokens. (Put the captured card facedown under the friendly unit until that unit leaves play.)',
    printings: [
        { set: 'TWI', number: 227 },
    ],
});
