// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: a1c040c9cad2ec28
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9829603191',
    title: 'Alliance Shield Generator',
    translatedTitles: { de: 'Schildgenerator der Allianz', es: 'Generador de escudo de la Alianza', fr: 'Générateur de Bouclier de l\'Alliance', it: 'Generatore dello Scudo dell\'Alleanza' },
    type: 'upgrade',
    cost: 2,
    power: 0,
    hp: 0,
    aspects: ['heroism', 'vigilance'],
    traits: ['fortification'],
    keywords: ['fortify'],
    text: 'Fortify (Attach this to your base, not a unit.)\nIf attached base would be dealt 5 or more damage, prevent that damage. If you do, defeat this upgrade and draw a card.',
    printings: [
        { set: 'HMW', number: 81 },
    ],
});
