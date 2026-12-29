// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 29e32d7f9925b97f
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6082600222',
    title: 'Fang Fighter Squadron',
    translatedTitles: { de: 'Fangjäger-Staffel', es: 'Escuadrón de cazas Colmillo', fr: 'Escadron de Chasseurs Fang', it: 'Squadriglia di Caccia Fang' },
    type: 'unit',
    cost: 5,
    power: 5,
    hp: 5,
    arena: 'space',
    aspects: ['command'],
    traits: ['mandalorian', 'transport', 'vehicle'],
    keywords: ['support'],
    text: 'Support (When you play this unit, you may attack with another unit. It gains this unit\'s other abilities for this attack.)',
    printings: [
        { set: 'ASH', number: 130 },
    ],
});
