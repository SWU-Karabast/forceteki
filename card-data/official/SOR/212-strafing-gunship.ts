// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: a3dd824e38c825e0
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5464125379',
    title: 'Strafing Gunship',
    translatedTitles: { de: 'Tieffliegendes Kanonenboot', es: 'Cañonera disparando a tierra', fr: 'Canonnière en Piqué', it: 'Cannoniera in Volo Radente' },
    type: 'unit',
    cost: 4,
    power: 3,
    hp: 4,
    arena: 'space',
    aspects: ['cunning'],
    traits: ['fighter', 'underworld', 'vehicle'],
    keywords: [],
    text: 'This unit can attack units in the ground arena.\nWhile this unit is attacking a ground unit, the defending unit gets –2/–0.',
    printings: [
        { set: 'SOR', number: 212 },
    ],
});
