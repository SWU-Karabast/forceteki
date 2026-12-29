// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b5c1ffc416d3bb59
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0220114200',
    title: 'Guild Ambush Team',
    translatedTitles: { de: 'Überfallteam der Gilde', es: 'Equipo de emboscada del Gremio', fr: 'Équipe d\'Embuscade de la Guilde', it: 'Squadra della Gilda Appostata' },
    type: 'unit',
    cost: 5,
    power: 5,
    hp: 4,
    arena: 'ground',
    aspects: ['cunning'],
    traits: ['bounty hunter'],
    keywords: ['ambush'],
    text: 'Ambush (When you play this unit, it may attack an enemy unit.)',
    printings: [
        { set: 'LAW', number: 239 },
    ],
});
