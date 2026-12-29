// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 6478e235093102a9
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1501441701',
    title: 'Strike Force X-Wing',
    translatedTitles: { de: 'X-Flügler-Einsatzteam', es: 'Ala-X de fuerza de choque', fr: 'X-Wing de la Force d\'Assaut', it: 'Ala-X della Squadra d\'Assalto' },
    type: 'unit',
    cost: 4,
    power: 3,
    hp: 2,
    arena: 'space',
    aspects: ['aggression', 'heroism'],
    traits: ['fighter', 'rebel', 'vehicle'],
    keywords: ['plot'],
    text: 'When Played: You may deal 2 damage to a ready unit.\nPlot (When you deploy a leader, you may play this card from your resources, paying its cost. Replace it with the top card of your deck.)',
    printings: [
        { set: 'SEC', number: 152 },
    ],
});
