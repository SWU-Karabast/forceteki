/**
 * The card sets the sweep has rewritten (plan, step 3.2), as `--sets` takes them. `npm run lki-codemod-swept`, which CI
 * runs, fails when the codemod would change any of their files, so that a change to the codemod, the engine or a swept
 * card cannot leave a swept set needing another sweep unnoticed. The PR that sweeps a set adds it here.
 */
export const SWEPT_SETS: readonly string[] = ['SOR', 'SHD'];
