// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f5f08b3eaeb790d9
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7420426716',
    title: 'Dagger Squadron Pilot',
    translatedTitles: { de: 'Pilot der Dagger-Staffel', es: 'Piloto del Escuadrón Daga', fr: 'Pilote de l\'Escadron Dagger', it: 'Pilota della Squadriglia Dagger' },
    type: 'unit',
    cost: 1,
    power: 2,
    hp: 1,
    arena: 'ground',
    aspects: ['cunning', 'heroism'],
    traits: ['pilot', 'rebel'],
    keywords: ['piloting'],
    pilotText: 'Piloting [1 resource Cunning Heroism] (You may play this as an upgrade on a friendly Vehicle without a Pilot.)',
    printings: [
        { set: 'JTL', number: 196 },
    ],
});
