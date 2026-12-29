import type { IMockCard, IOfficialCard } from '../../../../card-data/defineCard';
import { aspectPatch } from '../../../../card-data/patches/duplicateAspects';
import type { ICardDataPatches, ICardDataSources } from '../../../../scripts/cardData/generate';
import { buildCardData, officialCardsOf } from '../../../../scripts/cardData/generate';
import type { Ask, IMockToReplace } from '../../../../scripts/cardData/reconcile';
import { needsAnswers, ReconcileStoppedError, resolveMockDifferencesAsync } from '../../../../scripts/cardData/reconcile';
import { Aspect } from '../../../../server/game/core/Constants';

function record(id: string, title: string, number: number, fields: Partial<IOfficialCard> = {}): IOfficialCard {
    return { id, title, type: 'unit', cost: 2, power: 2, hp: 2, arena: 'ground', aspects: [], traits: [], keywords: [], printings: [{ set: 'SOR', number }], ...fields };
}

function mockOf(title: string, number: number, fields: Partial<IMockCard> = {}): IMockCard {
    return { title, type: 'unit', unique: false, cost: 2, power: 2, hp: 2, arena: 'ground', aspects: [], traits: [], printing: { set: 'SOR', number }, ...fields };
}

const noPatches: ICardDataPatches = { fieldPatchSources: {}, nameCorrections: {}, tokens: [], uniqueSymbol: {}, upgradeStats: {} };

/** A person answering each question in turn: the questions asked are kept, and one too many fails the spec. */
function person(...answers: string[]) {
    const questions: string[] = [];
    const ask: Ask = (question) => {
        questions.push(question);
        const answer = answers.shift();
        return answer == null ? Promise.reject(new Error(`unexpected question: ${question}`)) : Promise.resolve(answer);
    };
    return { ask, questions, unanswered: answers };
}

/** Reconciles mocks (by name unless `byPrinting` names them) with the official cards of these records. */
function reconcileAsync(records: IOfficialCard[], mocks: IMockCard[], ask: Ask, byPrinting: IMockCard[] = []) {
    const sources: ICardDataSources = {
        officialCards: records.map((value) => ({ path: `card-data/official/${value.id}.ts`, value })),
        sets: ['SOR'],
        mocks: [],
        mockReprints: [],
    };
    const toReplace: IMockToReplace[] = mocks.map((value, index) => ({
        mock: { path: `card-data/mocks/${index}.ts`, value },
        officialName: records[index].title.toLowerCase().replace(/ /g, '-'),
        byName: !byPrinting.includes(value),
    }));
    const buildOfficialCards = (patches: ICardDataPatches) => officialCardsOf(buildCardData(sources, patches));

    return resolveMockDifferencesAsync(toReplace, noPatches, buildOfficialCards, ask, () => undefined);
}

describe('Reconciling mocks with their official cards', function() {
    it('keeps the mock\'s value as a patch with the reason given, or accepts FFG\'s', async function() {
        const { ask, unanswered } = person('a', 'k', 'FFG is missing the printed Force trait');

        const additions = await reconcileAsync([record('0000000001', 'Osha', 1, { hp: 4 })], [mockOf('Osha', 1, { hp: 3, traits: ['force'] })], ask);

        expect(additions.cardCorrections).toEqual({ osha: { reason: 'FFG is missing the printed Force trait', fields: { traits: ['force'] } } });
        expect(unanswered).toEqual([]);
    });

    it('offers upgrade stats and a doubled aspect together, kept without a reason', async function() {
        const { ask, questions } = person('y');
        const upgrade = record('0000000001', 'Blade', 1, { type: 'upgrade', power: 0, hp: 0, arena: undefined });
        const doubled = record('0000000002', 'Rancor', 2, { aspects: ['aggression'] });

        const additions = await reconcileAsync([upgrade, doubled], [
            mockOf('Blade', 1, { type: 'upgrade', power: 2, hp: 1, arena: undefined, upgradePower: 2, upgradeHp: 1 }),
            mockOf('Rancor', 2, { aspects: ['aggression', 'aggression'] }),
        ], ask);

        expect(questions.length).toBe(1);
        expect(additions.upgradeStats).toEqual({ blade: [2, 1] });
        expect(additions.duplicateAspects).toEqual({ rancor: aspectPatch([Aspect.Aggression, Aspect.Aggression]) });
    });

    it('offers a leader\'s other side with the values FFG lacks, kept in specialLeaders.ts', async function() {
        const { ask, questions } = person('y');
        const leader = record('0000000001', 'Palpatine', 1, { type: 'leader', aspects: ['cunning', 'heroism'] });
        const mock = mockOf('Palpatine', 1, {
            type: 'leader', aspects: ['cunning', 'heroism'], backSideTitle: 'Darth Sidious', backSideAspects: ['villainy', 'cunning'], backSideTraits: ['sith'],
        });

        const additions = await reconcileAsync([leader], [mock], ask);

        expect(questions.length).toBe(1);
        expect(additions.specialLeaders).toEqual({
            palpatine: {
                reason: 'its other side is Darth Sidious, which the official data does not describe',
                fields: { backSideTitle: 'Darth Sidious', backSideAspects: ['cunning', 'villainy'], backSideTraits: ['sith'] },
            },
        });
        expect(additions.cardCorrections).toEqual({});
    });

    it('asks about an upgrade\'s upgrade stats alone, and only offers to keep those FFG lacks, which an upgrade needs', async function() {
        const { ask, questions } = person('n', 'k');
        const upgrade = record('0000000001', 'Blade', 1, { type: 'upgrade', power: 0, hp: 0, arena: undefined });

        const additions = await reconcileAsync([upgrade], [mockOf('Blade', 1, { type: 'upgrade', power: undefined, hp: undefined, arena: undefined, upgradePower: 2, upgradeHp: 0 })], ask);

        expect(questions[1]).toContain('upgradePower: keep the mock\'s 2 as a patch? (k = keep, q = quit)');
        expect(questions.length).toBe(2);
        expect(additions.upgradeStats).toEqual({ blade: [2, 0] });
    });

    it('compares a Piloting unit\'s Piloting as the mock\'s Piloting text gives it', async function() {
        const { ask, questions } = person('y');
        const pilot = record('0000000001', 'Pilot', 1, { keywords: ['piloting'], text: 'Piloting', pilotText: 'Piloting [2 resources]' });

        const additions = await reconcileAsync([pilot], [mockOf('Pilot', 1, { keywords: ['piloting'], pilotText: 'Piloting [2 resources]', upgradePower: 1, upgradeHp: 1 })], ask);

        expect(questions.length).toBe(1);
        expect(additions.upgradeStats).toEqual({ pilot: [1, 1] });
        expect(additions.cardCorrections).toEqual({});
    });

    it('stops, with nothing kept, when the answers leave an official card without a value its type needs', async function() {
        const pilot = record('0000000001', 'Pilot', 1, { keywords: ['piloting'], text: 'Piloting', pilotText: 'Piloting [2 resources]' });

        await expectAsync(reconcileAsync([pilot], [mockOf('Pilot', 1)], person('a').ask))
            .toBeRejectedWithError(ReconcileStoppedError, /pilot has no upgrade power\/HP: add them to card-data\/mocks\/0\.ts/);
    });

    it('asks whether a mock with an official card\'s printing is that card, and stops if it is not', async function() {
        const mock = mockOf('Another Name', 1);

        await expectAsync(reconcileAsync([record('0000000001', 'Osha', 1)], [mock], person('n').ask, [mock])).toBeRejectedWithError(ReconcileStoppedError, /Correct the printing/);
    });

    it('keeps the mock\'s name as a name correction, and keys the card\'s other patches by it', async function() {
        const mock = mockOf('Resistance Is Pointless', 1, { cost: 1 });

        const additions = await reconcileAsync([record('0000000001', 'Pointless to Resist', 1)], [mock], person('y', 'k', 'misspelled', 'k', 'wrong cost').ask, [mock]);

        expect(additions.nameCorrections).toEqual({ 'pointless-to-resist': { reason: 'misspelled', title: 'Resistance Is Pointless' } });
        expect(additions.cardCorrections).toEqual({ 'resistance-is-pointless': { reason: 'wrong cost', fields: { cost: 1 } } });
    });

    it('keeps a keyword through the keyword list if that is enough, else through the mock\'s text', async function() {
        const mock = mockOf('Osha', 1, { keywords: ['raid 2'], text: 'Raid 2' });

        const unlisted = await reconcileAsync([record('0000000001', 'Osha', 1, { keywords: [], text: 'Raid 2' })], [mock], person('k', 'not listed').ask);
        const otherValue = await reconcileAsync([record('0000000001', 'Osha', 1, { keywords: ['raid'], text: 'Raid 3' })], [mock], person('k', 'misprint').ask);

        expect(unlisted.cardCorrections).toEqual({ osha: { reason: 'not listed', fields: { keywords: ['raid'] } } });
        expect(otherValue.cardCorrections).toEqual({ osha: { reason: 'misprint', fields: { keywords: ['raid'], text: 'Raid 2' } } });
    });

    it('keeps the arena and whether the card is unique as patches, with their reasons joined', async function() {
        const additions = await reconcileAsync(
            [record('0000000001', 'Osha', 1, { arena: 'space' })],
            [mockOf('Osha', 1, { unique: true })],
            person('k', 'FFG has the wrong arena', 'k', 'FFG lacks the unique dot').ask
        );

        expect(additions.cardCorrections).toEqual({ osha: { reason: 'FFG has the wrong arena; FFG lacks the unique dot', fields: { arena: 'ground', unique: true } } });
    });

    it('keeps a leader\'s keyword through its deployed side\'s text, if its keyword list is not enough', async function() {
        const leader = record('0000000001', 'General', 1, { type: 'leader', keywords: ['overwhelm'], deployBox: 'When Deployed: Draw a card.' });

        const additions = await reconcileAsync([leader], [mockOf('General', 1, { type: 'leader', keywords: ['overwhelm'], deployBox: 'Overwhelm' })], person('k', 'misprint').ask);

        expect(additions.cardCorrections).toEqual({ general: { reason: 'misprint', fields: { keywords: ['overwhelm'], deployBox: 'Overwhelm' } } });
    });

    it('only offers to accept a value no patch can change, such as the type', async function() {
        const { ask, questions } = person('a', 'a', 'a', 'a');

        const additions = await reconcileAsync([record('0000000001', 'Osha', 1, { type: 'event', power: undefined, hp: undefined, arena: undefined })], [mockOf('Osha', 1)], ask);

        expect(questions[0]).toContain('type: accept FFG\'s event? (a = accept, q = quit)');
        expect(additions.cardCorrections).toEqual({});
    });

    it('stops at q, with nothing kept', async function() {
        await expectAsync(reconcileAsync([record('0000000001', 'Osha', 1, { hp: 4 })], [mockOf('Osha', 1)], person('q').ask)).toBeRejectedWithError(ReconcileStoppedError);
    });

    it('needs no answers for mocks that agree with their official cards by name', function() {
        const official = officialCardsOf(buildCardData({
            officialCards: [{ path: 'card-data/official/1.ts', value: record('0000000001', 'Osha', 1) }], sets: ['SOR'], mocks: [], mockReprints: [],
        }, noPatches));
        const mock: IMockToReplace = { mock: { path: 'card-data/mocks/0.ts', value: mockOf('Osha', 1) }, officialName: 'osha', byName: true };

        expect(needsAnswers([mock], official)).toBeFalse();
        expect(needsAnswers([{ ...mock, byName: false }], official)).toBeTrue();
        expect(needsAnswers([{ ...mock, mock: { ...mock.mock, value: mockOf('Osha', 1, { hp: 3 }) } }], official)).toBeTrue();
    });
});
