import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import type { IMockCard } from '../../../../card-data/defineCard';
import { loadRemovedMocks } from '../../../../scripts/cardData/checkMockChanges';
import type { ICardDataSources } from '../../../../scripts/cardData/generate';
import { mockCardPath } from '../../../../scripts/cardData/mocks';
import { makeTemporaryFolder, mockFileText, transpilingLoader, writeFile } from './cardDataFolder';

const wampa: IMockCard = { title: 'Wampa', type: 'unit', unique: false, cost: 4, power: 4, hp: 5, arena: 'ground', printing: { set: 'SKY', number: 10 } };
const osha: IMockCard = { title: 'Osha', type: 'unit', unique: false, cost: 2, power: 2, hp: 2, arena: 'ground', printing: { set: 'SKY', number: 20 } };
const rey: IMockCard = { title: 'Rey', type: 'unit', unique: true, cost: 3, power: 3, hp: 3, arena: 'ground', printing: { set: 'SKY', number: 30 } };

const mockPath = (mock: IMockCard) => `card-data/mocks/${mockCardPath(mock)}`;

describe('Finding the mocks a branch removes', function() {
    let root: string;

    /** An empty file for git's global settings, so those of whoever runs the spec (signing, hooks) do not apply. */
    let gitConfig: string;

    /** Runs git in the repository. */
    function git(...args: string[]): string {
        return execFileSync('git', args, {
            cwd: root,
            encoding: 'utf8',
            env: {
                ...process.env,
                GIT_CONFIG_GLOBAL: gitConfig,
                GIT_CONFIG_NOSYSTEM: '1',
                GIT_AUTHOR_NAME: 'Spec',
                GIT_AUTHOR_EMAIL: 'spec@example.com',
                GIT_COMMITTER_NAME: 'Spec',
                GIT_COMMITTER_EMAIL: 'spec@example.com',
            },
        });
    }

    function commit(message: string) {
        git('add', '-A');
        git('commit', '-q', '-m', message);
    }

    function writeMock(mock: IMockCard, text = mockFileText(mock)) {
        writeFile(root, mockPath(mock), text);
    }

    /** The working tree's card-data/, as far as finding the removed mocks reads it: its mocks. */
    function sourcesWith(mocks: IMockCard[]): ICardDataSources {
        return { officialCards: [], sets: [], mocks: mocks.map((value) => ({ path: mockPath(value), value })), mockReprints: [] };
    }

    beforeEach(function() {
        root = makeTemporaryFolder();
        gitConfig = `${root}.gitconfig`;
        fs.writeFileSync(gitConfig, '');
        git('init', '-q', '-b', 'main');
        writeFile(root, 'card-data/defineCard.ts', 'export function defineMock(card: unknown) {\n    return card;\n}\n');
        writeFile(root, 'card-data/mocks/reprints.ts', 'export default [];\n');
        writeMock(wampa);
        writeMock(osha);
        commit('the base');
        git('checkout', '-q', '-b', 'feature');
    });

    afterEach(function() {
        fs.rmSync(root, { recursive: true, force: true });
        fs.rmSync(gitConfig, { force: true });
    });

    it('are the mocks the working tree has deleted, as they were where it branched', function() {
        writeMock({ ...wampa, cost: 5 });
        commit('a change on the branch');
        fs.rmSync(path.join(root, mockPath(wampa)));

        expect(loadRemovedMocks('main', sourcesWith([osha]), root, transpilingLoader)).toEqual([{ path: mockPath(wampa), value: wampa }]);
    });

    it('leave out the mocks the base has gained since, and a mock moved to another file', function() {
        git('checkout', '-q', 'main');
        writeMock(rey);
        commit('a mock added after the branch');
        git('checkout', '-q', 'feature');

        const moved: IMockCard = { ...osha, printing: { set: 'SKY', number: 21 } };
        fs.rmSync(path.join(root, mockPath(osha)));
        writeMock(moved);

        expect(loadRemovedMocks('main', sourcesWith([wampa, moved]), root, transpilingLoader)).toEqual([]);
    });

    it('load a removed mock with the rest of card-data/ as it was, which it can import from, and nothing else', function() {
        git('checkout', '-q', 'main');
        writeFile(root, 'card-data/mockValues.ts', 'export const wampaCost = 4;\n');
        writeMock(wampa, mockFileText(wampa).replace('"cost": 4', '"cost": wampaCost')
            .replace('\n', '\nimport { wampaCost } from \'../../mockValues\';\n'));
        writeMock(rey, mockFileText(rey).replace('"cost": 3', '"cost": reyCost')
            .replace('\n', '\nimport { reyCost } from \'../../../server/reyValues\';\n'));
        commit('mocks with imports');
        git('checkout', '-q', '-b', 'later');
        fs.rmSync(path.join(root, 'card-data/mockValues.ts'));
        fs.rmSync(path.join(root, mockPath(wampa)));

        expect(loadRemovedMocks('main', sourcesWith([osha, rey]), root, transpilingLoader)).toEqual([{ path: mockPath(wampa), value: wampa }]);

        fs.rmSync(path.join(root, mockPath(rey)));
        expect(() => loadRemovedMocks('main', sourcesWith([osha]), root, transpilingLoader))
            .toThrowError(/card-data\/mocks\/SKY\/030-rey\.ts, as it was at \w+, cannot be loaded: .* it can import only from card-data\//);
    });
});
