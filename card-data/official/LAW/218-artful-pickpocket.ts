// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: e7929ab108a3e8f8
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7521267293',
    title: 'Artful Pickpocket',
    translatedTitles: { de: 'Gewiefte Taschendiebin', es: 'Carterista habilidosa', fr: 'Pickpocket Habile', it: 'Borseggiatrice Scaltra' },
    type: 'unit',
    cost: 2,
    power: 3,
    hp: 2,
    arena: 'ground',
    aspects: ['cunning', 'heroism'],
    traits: ['underworld'],
    keywords: ['saboteur'],
    text: 'Saboteur (When this unit attacks, ignore Sentinel and defeat the defender\'s Shields.)',
    printings: [
        { set: 'LAW', number: 218 },
    ],
});
