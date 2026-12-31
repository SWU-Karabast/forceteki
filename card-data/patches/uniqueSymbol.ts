// Cards whose text has the unique symbol. The official API uses the Cunning icon for it, so "a non-unique unit" would
// read "a non-Cunning unit". The engine does not read those words, but people and agents implementing a card from
// test/json do. The data cannot tell the two icons apart, so each field listed here has its one "Cunning" (the
// unique symbol) replaced with "unique", along with the "(unique)" or "(non-unique)" reminder that LOF and SEC cards
// print after it; the run fails if a listed field has more than one.

import type { UniqueSymbolField } from './index';

export const uniqueSymbol: Record<string, UniqueSymbolField[]> = {
    'agent-kallus#seeking-the-rebels': ['text'],
    'alexsandr-kallus#with-new-purpose': ['text'],
    'allegiant-general-pryde#ruthless-and-loyal': ['text'],
    'always-two': ['text'],
    'atst-raider': ['text'],
    'bounty-hunters-quarry': ['text'],
    'brothers': ['text'],
    'clone': ['text'],
    'command': ['text'],
    'creative-thinking': ['text'],
    'criminal-muscle': ['text'],
    'dragonboat-freighter': ['text'],
    'drk1-probe-droid': ['text'],
    'enticing-reward': ['text'],
    'evade-arrest': ['text'],
    'fetts-firespray#pursuing-the-bounty': ['text'],
    'figure-of-unity': ['text'],
    'finn#looking-closer': ['text'],
    'finn#on-the-run': ['text'],
    'force-speed': ['text'],
    'garnac#let-the-hunt-begin': ['text'],
    'grogu#charming-companion': ['epicAction'],
    'guild-target': ['text'],
    'hera-syndulla#spectre-two': ['deployBox'],
    'hunter#outcast-sergeant': ['text', 'deployBox'],
    'invincible#naval-adversary': ['text'],
    'kaydel-connix#for-our-survival': ['text'],
    'lor-san-tekka#secret-keeper': ['text'],
    'luke-skywalker#a-heros-beginning': ['text'],
    'mastery': ['text'],
    'moff-gideon#remnant-commander': ['text'],
    'moral-authority': ['text'],
    'protectorate-fighter': ['text'],
    'rose-tico#now-its-worth-it': ['text'],
    'sabine-wren#spectre-five': ['text'],
    'starfortress-heavy-bomber': ['text'],
    'the-darksaber#icon-of-leadership': ['text'],
    'the-elite-squad#neutralizing-insurgents': ['text'],
    'top-target': ['text'],
};
