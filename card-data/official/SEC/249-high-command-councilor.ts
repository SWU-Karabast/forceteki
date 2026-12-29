// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: ec4ebc937bf8a5bc
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9716623420',
    title: 'High Command Councilor',
    translatedTitles: { de: 'Ratsmitglied des Oberkommandos', es: 'Consejero del Alto Mando', fr: 'Conseiller du Haut Commandement', it: 'Consigliere dell\'Alto Comando' },
    type: 'unit',
    cost: 2,
    power: 1,
    hp: 4,
    arena: 'ground',
    aspects: ['heroism'],
    traits: ['official', 'rebel'],
    keywords: ['raid'],
    text: 'While you control another Official unit, this unit gains Raid 2. (It gets +2/+0 while attacking.)',
    printings: [
        { set: 'SEC', number: 249 },
    ],
});
