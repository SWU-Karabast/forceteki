// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: cc5b1cacf8085dd8
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3206848209',
    title: 'Remote Escort Tank',
    translatedTitles: { de: 'Panzer-Eskorte durch die Wildnis', es: 'Tanque de escolta remota', fr: 'Tank d\'Escorte Isolé', it: 'Carro da Scorta Remoto' },
    type: 'unit',
    cost: 6,
    power: 5,
    hp: 5,
    arena: 'ground',
    aspects: ['heroism'],
    traits: ['republic', 'tank', 'vehicle'],
    keywords: ['plot', 'sentinel'],
    text: 'When Played: Give a unit Sentinel for this phase.\nPlot (When you deploy a leader, you may play this card from your resources, paying its cost. Replace it with the top card of your deck.)',
    printings: [
        { set: 'SEC', number: 255 },
    ],
});
