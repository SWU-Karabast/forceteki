// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: ea6410ca44ae6fd6
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1302133998',
    title: 'Impropriety Among Thieves',
    translatedTitles: { de: 'Wer wird denn gleich persönlich werden?', es: 'Incorrección entre ladrones', fr: 'Malhonnêteté entre Voleurs', it: 'Scorrettezze tra Ladri' },
    type: 'event',
    cost: 4,
    aspects: ['cunning'],
    traits: ['trick'],
    keywords: [],
    text: 'Choose a ready non-leader unit controlled by each player. If you do, each player takes control of the chosen unit controlled by the player to their right. At the start of the regroup phase, each player takes control of each unit they own that was chosen for this ability.',
    printings: [
        { set: 'TWI', number: 204 },
    ],
});
