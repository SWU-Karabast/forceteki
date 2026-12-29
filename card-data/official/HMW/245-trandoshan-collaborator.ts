// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: eb5eada46841e820
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8043986246',
    title: 'Trandoshan Collaborator',
    translatedTitles: { de: 'Trandoshanischer Kollaborateur', es: 'Colaborador trandoshano', fr: 'Collaborateur Trandoshan', it: 'Collaboratore Trandoshano' },
    type: 'unit',
    cost: 3,
    power: 1,
    hp: 4,
    arena: 'ground',
    aspects: ['villainy'],
    traits: ['imperial'],
    keywords: ['raid', 'saboteur'],
    text: 'Raid 3 (This unit gets +3/+0 while attacking.)\nSaboteur (When this unit attacks, ignore Sentinel and defeat the defender\'s Shields.)',
    printings: [
        { set: 'HMW', number: 245 },
    ],
});
