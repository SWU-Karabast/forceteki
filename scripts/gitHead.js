const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// The commit a checkout's HEAD points at, for the card data check every build makes (generateCardsIfStale.js). It is
// read from the .git files, which takes well under a millisecond, where starting git takes tens of milliseconds on
// Windows. What the files do not settle (ref storage other than files, an unborn branch) is left to git.

const objectIdPattern = /^[0-9a-f]{40}([0-9a-f]{24})?$/;

// Variables that point git at a repository, as git sets some of them for a hook, which may run a build: unset, so git
// answers for the checkout it is run in.
const repositoryVariables = ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_COMMON_DIR', 'GIT_INDEX_FILE', 'GIT_OBJECT_DIRECTORY', 'GIT_ALTERNATE_OBJECT_DIRECTORIES'];

/** The environment to run git in, for the checkout it is run in. */
function gitEnvironment() {
    return Object.fromEntries(Object.entries(process.env).filter(([name]) => !repositoryVariables.includes(name)));
}

/** The git directory of the checkout at `root` (a worktree's own), or null when `root` is not the top of a checkout. */
function findGitDir(root) {
    const dotGit = path.join(root, '.git');
    if (!fs.existsSync(dotGit)) {
        return null;
    }
    if (fs.statSync(dotGit).isDirectory()) {
        return dotGit;
    }

    // a worktree's .git is a file naming its git directory
    const match = (/^gitdir: (.+)$/m).exec(fs.readFileSync(dotGit, 'utf8'));
    return match ? path.resolve(root, match[1].trim()) : null;
}

/** What a ref holds (an object id, or `ref: <other ref>`) from the loose ref files or packed-refs, or null. */
function readRef(gitDir, commonDir, ref) {
    // a worktree keeps its own refs (HEAD, refs/bisect, refs/worktree) in its git directory, and shares the rest
    for (const dir of new Set([gitDir, commonDir])) {
        const loose = path.join(dir, ref);
        if (fs.existsSync(loose) && fs.statSync(loose).isFile()) {
            return fs.readFileSync(loose, 'utf8').trim();
        }
    }

    const packedRefs = path.join(commonDir, 'packed-refs');
    if (!fs.existsSync(packedRefs)) {
        return null;
    }
    for (const line of fs.readFileSync(packedRefs, 'utf8').split('\n')) {
        const [id, name] = line.trim().split(' ');
        if (name === ref) {
            return id;
        }
    }
    return null;
}

/** The commit HEAD points at, from the .git files alone, or null when they do not settle it. */
function readHeadCommitFromFiles(root) {
    const gitDir = findGitDir(root);
    if (gitDir === null) {
        return null;
    }
    const commonDirFile = path.join(gitDir, 'commondir');
    const commonDir = fs.existsSync(commonDirFile) ? path.resolve(gitDir, fs.readFileSync(commonDirFile, 'utf8').trim()) : gitDir;
    if (fs.existsSync(path.join(commonDir, 'reftable'))) {
        return null;
    }

    let value = fs.readFileSync(path.join(gitDir, 'HEAD'), 'utf8').trim();
    for (let depth = 0; depth < 5 && value !== null && value.startsWith('ref: '); depth++) {
        value = readRef(gitDir, commonDir, value.slice('ref: '.length).trim());
    }
    return value !== null && objectIdPattern.test(value) ? value : null;
}

/**
 * What git prints for `args`, run in the checkout at `root`, without its trailing newline; null when `root` is not
 * the top of a checkout (so git never answers for a repository around it) or git fails or is missing.
 */
function gitOutput(root, args) {
    if (findGitDir(root) === null) {
        return null;
    }
    try {
        return execFileSync('git', args, { cwd: root, env: gitEnvironment(), encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trimEnd();
    } catch {
        return null;
    }
}

/** The commit HEAD points at in the checkout at `root`, or null when it is not a checkout or has no commit yet. */
function headCommit(root) {
    try {
        const fromFiles = readHeadCommitFromFiles(root);
        if (fromFiles !== null) {
            return fromFiles;
        }
    } catch {
        // a .git layout the files reading does not expect: git settles it
    }
    return gitOutput(root, ['rev-parse', '--verify', '--quiet', 'HEAD']);
}

module.exports = { gitEnvironment, gitOutput, headCommit, readHeadCommitFromFiles };
