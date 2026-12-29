// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 3e669f4b3b777ec2
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6234240452',
    title: 'Yellow Aces Bomber',
    translatedTitles: { de: 'Bomber der Gelben Asse', es: 'Bombardero de los Ases Amarillos', fr: 'Bombardier des As Jaunes', it: 'Bombardiere degli Assi Gialli' },
    type: 'unit',
    cost: 3,
    power: 2,
    hp: 4,
    arena: 'space',
    aspects: ['heroism'],
    traits: ['fighter', 'new republic', 'vehicle'],
    keywords: ['support'],
    text: 'Support (When you play this unit, you may attack with another unit. It gains this unit\'s other abilities for this attack.)\nOn Attack: If this unit is upgraded, deal 2 damage to a base.',
    printings: [
        { set: 'ASH', number: 253 },
    ],
});
