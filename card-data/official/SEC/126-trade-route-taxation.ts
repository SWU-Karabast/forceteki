// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 886ba8ea2aa999b7
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3776423866',
    title: 'Trade Route Taxation',
    translatedTitles: { de: 'Besteuerung der Handelsrouten', es: 'Impuestos sobre las rutas comerciales', fr: 'Taxation des Routes Commerciales', it: 'Tassazione delle Rotte Commerciali' },
    type: 'event',
    cost: 2,
    aspects: ['command'],
    traits: ['law'],
    keywords: ['plot'],
    text: 'Choose an opponent. If you control more units than that opponent, they can\'t play events for this phase.\nPlot (When you deploy a leader, you may play this card from your resources, paying its cost. Replace it with the top card of your deck.)',
    printings: [
        { set: 'SEC', number: 126 },
    ],
});
