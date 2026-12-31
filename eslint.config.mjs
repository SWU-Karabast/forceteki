import jasmine from "eslint-plugin-jasmine";
import globals from "globals";
import eslint from '@eslint/js';
import tseslint from 'typescript-eslint';
import stylistic from '@stylistic/eslint-plugin';
import eslintPluginImportX from 'eslint-plugin-import-x';
import tsParser from '@typescript-eslint/parser';
import unusedImports from "eslint-plugin-unused-imports";
import noRawTokenText from './eslint-rules/no-raw-token-text.mjs';
import stateRefArrayRequiresIStateArray from './eslint-rules/state-ref-array-requires-istatearray.mjs';
import noEventGeneratedTokens from './eslint-rules/no-event-generated-tokens.mjs';
import noLkiEngineAccess from './eslint-rules/no-lki-engine-access.mjs';
import lkiCandidateName from './eslint-rules/lki-candidate-name.mjs';
import noLkiViewIdentity from './eslint-rules/no-lki-view-identity.mjs';
import preferExcludeSelf from './eslint-rules/prefer-exclude-self.mjs';
import { readFileSync } from 'node:fs';

// One object for every block that uses it: flat config refuses a plugin redefined with a different object.
const forcetekiPlugin = {
    rules: {
        'no-raw-token-text': noRawTokenText,
        'state-ref-array-requires-istatearray': stateRefArrayRequiresIStateArray,
        'no-event-generated-tokens': noEventGeneratedTokens,
        'no-lki-engine-access': noLkiEngineAccess,
        'lki-candidate-name': lkiCandidateName,
        'no-lki-view-identity': noLkiViewIdentity,
        'prefer-exclude-self': preferExcludeSelf,
    }
};

// The card sets the LKI sweep has rewritten, as the codemod's `--sets` takes them (`SOR` is the folder `01_SOR`).
// LKI migration, temporary: goes, with the block below that reads it, once every set is swept and the codemod is
// deleted (when the migration is complete); see "Coming next" in long-term-project-docs/lki-migration-guide.md.
// Final form: deleted at C13, with the block below that reads it and the `readFileSync` import; `'forceteki/prefer-exclude-self': 'error',` then joins the rules for `server/game/cards/**/*.ts`.
const lkiSweptSets = JSON.parse(readFileSync(new URL('./scripts/lki-codemod/sweptSets.json', import.meta.url), 'utf8'));

export default tseslint.config(
    {
        // card-data/official is written by `npm run fetch-cards`, never by hand (its files are checksummed)
        ignores: ["build/**", "legacy_jigoku/**", "node_modules/**", "card-data/official/**"],
    },
    {
        files: ["**/*.js", "**/*.ts"],
        ...jasmine.configs.recommended,
        ...eslint.configs.recommended,
        ...eslintPluginImportX.flatConfigs.recommended,
        ...eslintPluginImportX.flatConfigs.typescript,
        extends: [
            stylistic.configs['all-flat']
        ],
        plugins: {
            jasmine,
            '@stylistic': stylistic,
            "unused-imports": unusedImports,
            'import-x': eslintPluginImportX
        },

        languageOptions: {
            globals: {
                ...globals.node,
                ...globals.jasmine,
            },

            ecmaVersion: 2022,
            sourceType: "commonjs",
        },
        rules: {
            "jasmine/no-spec-dupes": 0,
            "jasmine/no-suite-dupes": 0,
            "jasmine/missing-expect": 1,
            "jasmine/new-line-before-expect": 0,
            "jasmine/prefer-toHaveBeenCalledWith": 0,
            "jasmine/new-line-between-declarations": 2,

            "import-x/newline-after-import": ["error"],

            "@stylistic/spaced-comment": ["error", "always"],
            "@stylistic/function-call-spacing": ["error", "never"],
            "@stylistic/padded-blocks": ["error", "never"],
            "@stylistic/object-curly-spacing": ["error", "always"],
            "@stylistic/function-paren-newline": ["off"],
            "@stylistic/function-call-argument-newline": ["off"],
            "@stylistic/object-property-newline": ["off"],
            "@stylistic/space-before-function-paren": ["off"],
            "@stylistic/lines-between-class-members": ["error", "always", { "exceptAfterSingleLine": true }],
            "@stylistic/quote-props": ["error", "as-needed"],
            "@stylistic/array-element-newline": ["off"],
            "@stylistic/multiline-ternary": ["off"],
            "@stylistic/array-bracket-newline": ["off"],
            "@stylistic/implicit-arrow-linebreak": ["off"],
            "@stylistic/no-multi-spaces": ["error", { "ignoreEOLComments": true }],
            "@stylistic/multiline-comment-style": ["off"],
            "@stylistic/dot-location": ["error", "property"],
            "@stylistic/no-extra-parens": ["off"],
            "@stylistic/comma-dangle": ["error", "only-multiline"],
            "@stylistic/eol-last": ["off"],
            "@stylistic/quotes": ["error", "single"],
            "@stylistic/indent": ["error", 4, {
                "SwitchCase": 1,
            }],
            "@stylistic/lines-around-comment": ["error", {
                "beforeBlockComment": true,
                "afterBlockComment": false,
                "beforeLineComment": false,
                "afterLineComment": false,
                "allowBlockStart": true,
                "allowBlockEnd": true,
                "allowObjectStart": true,
                "allowObjectEnd": true,
                "allowArrayStart": true,
                "allowArrayEnd": true,
                "allowClassStart": true,
                "allowClassEnd": true,
            }],

            "require-await": ["error"],
            "global-strict": 0,
            "brace-style": ["error", "1tbs"],
            "no-sparse-arrays": ["warn"],
            eqeqeq: ["error", "always", { "null": "ignore" }],
            "no-else-return": ["error"],
            "no-extra-bind": ["error"],
            curly: ["error", "all"],
            "no-invalid-this": ["error"],
            "no-useless-escape": ["warn"],
            "no-useless-concat": ["warn"],
            "no-useless-constructor": ["warn"],
            "array-bracket-spacing": ["error", "never"],

            // uncomment for checking import cycles (too slow to leave on all the time)
            // "import-x/no-cycle": ["error"],

            "no-unused-vars": "off", // or "@typescript-eslint/no-unused-vars": "off",
            "unused-imports/no-unused-imports": "error",
            "unused-imports/no-unused-vars": [
                "warn",
                {
                    "vars": "all",
                    "varsIgnorePattern": "^_",
                    "args": "after-used",
                    "argsIgnorePattern": "^_",
                },
            ]
        },
    },
    {
        files: ["**/*.ts"],
        ignores: ["test/**"],
        extends: [
            ...tseslint.configs.strict,
            ...tseslint.configs.stylistic,
        ],
        // uncomment for checking import cycles (too slow to leave on all the time)
        // languageOptions: {
        //     parser: tsParser,
        //     sourceType: 'module',
        //     parserOptions: {
        //       projectService: true
        //     }
        // },
        rules: {
            "@typescript-eslint/no-unused-vars": ["error", {
                "vars": "local",
            }],
            "@typescript-eslint/no-explicit-any": ["warn"],
            "@typescript-eslint/no-inferrable-types": ["error", {
                "ignoreParameters": true
            }],
            "@typescript-eslint/consistent-type-assertions": ["error", {
                "assertionStyle": "as",
                "objectLiteralTypeAssertions": "never"
            }],
            "@typescript-eslint/ban-ts-comment": ["warn"],
            "@typescript-eslint/no-unused-vars": ["warn"],
            "@typescript-eslint/prefer-namespace-keyword": "off",
            "@typescript-eslint/explicit-member-accessibility": "error",
            "@typescript-eslint/no-namespace": "off",
            "@stylistic/type-annotation-spacing": ["error"],
            "@typescript-eslint/consistent-type-imports": "error",

            // uncomment for checking correct async method calls (too slow to leave on all the time)
            // "@typescript-eslint/no-floating-promises": ["error"],
            // "@typescript-eslint/no-misused-promises": ["error"],

            // uncomment for checking import cycles (too slow to leave on all the time)
            // "import-x/no-cycle": ["error"],
            // "@typescript-eslint/consistent-type-exports": "error",
        }
    },
    {
        files: ["test/**/*.ts"],
        extends: [
            ...tseslint.configs.strict,
            ...tseslint.configs.stylistic,
        ],
        rules: {
            "jasmine/no-spec-dupes": 0,
            "jasmine/no-suite-dupes": 0,
            "jasmine/missing-expect": 1,
            "jasmine/new-line-before-expect": 0,
            "jasmine/prefer-toHaveBeenCalledWith": 0,
            "jasmine/new-line-between-declarations": 2,

            "import-x/newline-after-import": ["error"],

            "@stylistic/spaced-comment": ["error", "always"],
            "@stylistic/function-call-spacing": ["error", "never"],
            "@stylistic/padded-blocks": ["error", "never"],
            "@stylistic/object-curly-spacing": ["error", "always"],
            "@stylistic/function-paren-newline": ["off"],
            "@stylistic/function-call-argument-newline": ["off"],
            "@stylistic/object-property-newline": ["off"],
            "@stylistic/space-before-function-paren": ["off"],
            "@stylistic/lines-between-class-members": ["error", "always", { "exceptAfterSingleLine": true }],
            "@stylistic/quote-props": ["error", "as-needed"],
            "@stylistic/array-element-newline": ["off"],
            "@stylistic/multiline-ternary": ["off"],
            "@stylistic/array-bracket-newline": ["off"],
            "@stylistic/implicit-arrow-linebreak": ["off"],
            "@stylistic/no-multi-spaces": ["error", { "ignoreEOLComments": true }],
            "@stylistic/multiline-comment-style": ["off"],
            "@stylistic/dot-location": ["error", "property"],
            "@stylistic/no-extra-parens": ["off"],
            "@stylistic/comma-dangle": ["error", "only-multiline"],
            "@stylistic/eol-last": ["off"],
            "@stylistic/quotes": ["error", "single"],
            "@stylistic/indent": ["error", 4, {
                "SwitchCase": 1,
            }],
            "@stylistic/lines-around-comment": ["error", {
                "beforeBlockComment": true,
                "afterBlockComment": false,
                "beforeLineComment": false,
                "afterLineComment": false,
                "allowBlockStart": true,
                "allowBlockEnd": true,
                "allowObjectStart": true,
                "allowObjectEnd": true,
                "allowArrayStart": true,
                "allowArrayEnd": true,
                "allowClassStart": true,
                "allowClassEnd": true,
            }],

            "global-strict": 0,
            "brace-style": ["error", "1tbs"],
            "no-sparse-arrays": ["warn"],
            eqeqeq: ["error", "always", { "null": "ignore" }],
            "no-else-return": ["error"],
            "no-extra-bind": ["error"],
            curly: ["error", "all"],
            "no-invalid-this": ["error"],
            "no-useless-escape": ["warn"],
            "no-useless-concat": ["warn"],
            "no-useless-constructor": ["warn"],
            "array-bracket-spacing": ["error", "never"],
            "@typescript-eslint/no-unused-vars": ["error", {
                "vars": "local",
            }],
            "@typescript-eslint/no-explicit-any": ["warn"],
            "@typescript-eslint/no-inferrable-types": ["error", {
                "ignoreParameters": true
            }],
            "@typescript-eslint/consistent-type-assertions": ["error", {
                "assertionStyle": "as",
                "objectLiteralTypeAssertions": "never"
            }],
            "@typescript-eslint/ban-ts-comment": ["warn"],
            "@typescript-eslint/no-unused-vars": ["warn"],
            "@typescript-eslint/prefer-namespace-keyword": "off",
            "@typescript-eslint/explicit-member-accessibility": "error",
            "@typescript-eslint/no-namespace": "off"
        }
    },
    {
        // The connection-layer specs drive the server through its two entry points, HTTP and sockets. Casting to
        // `any` to reach into it (a private field, a method replaced on the instance) is how earlier specs got
        // around missing seams, and such specs keep passing after the thing they replaced has changed. Add the
        // seam instead - a protected member, a harness accessor, an injected collaborator. Not
        // `no-explicit-any`: that is a warning repo-wide and CI runs `--quiet`, and the harmful form is the cast.
        files: ["test/server/gamenode/**/*.ts", "test/helpers/server/**/*.ts"],
        rules: {
            "no-restricted-syntax": ["error", {
                selector: "TSAsExpression[typeAnnotation.type='TSAnyKeyword']",
                message: "Do not cast to `any` to reach into the server or the harness. Add a seam instead (a protected member, a harness accessor, an injected collaborator). If the reach cannot be avoided yet, disable this rule on that line and say what removes the need."
            }],
        }
    },
    {
        files: ["server/game/**/*.ts"],
        ignores: ["server/game/core/utils/TextHelper.ts"],
        plugins: {
            forceteki: forcetekiPlugin
        },
        rules: {
            'forceteki/no-raw-token-text': 'error',
            'forceteki/state-ref-array-requires-istatearray': 'error',
            'forceteki/no-event-generated-tokens': 'error',
        }
    },
    {
        // Card code reads a card through the getter its setup receives and holds references as `ICardReference`,
        // which has no way back to the card. This catches the engine-side escape hatches around that (D-28).
        files: ["server/game/cards/**/*.ts"],
        plugins: {
            forceteki: forcetekiPlugin
        },
        rules: {
            'forceteki/no-lki-engine-access': 'error',

            // LKI migration, temporary: off until the PR after the SOR and SHD sweep hands every selector callback
            // its candidate's current view (D-38). That PR renames the candidates and turns both rules on; see
            // "Coming next" in long-term-project-docs/lki-migration-guide.md.
            // Final form, roughly: `'forceteki/lki-candidate-name': 'error',` and `'forceteki/no-lki-view-identity': 'error',`.
            'forceteki/lki-candidate-name': 'off',
            'forceteki/no-lki-view-identity': 'off',
        }
    },
    {
        // A read through the getter narrows its view with calls, as in
        // `cardStates.getLastKnownProperties(card).asUnit().asInPlay().isUpgraded()`, so card code keeps a chain of up
        // to four calls on one line, where the default breaks it after two. The LKI codemod's fixtures are card code,
        // formatted as card code by its tests.
        // LKI migration, temporary: the fixtures' glob goes with the codemod, which is deleted once the migration is
        // complete; see "Coming next" in long-term-project-docs/lki-migration-guide.md.
        // Final form, roughly: `files: ["server/game/cards/**/*.ts"],`, without the sentence above on the fixtures.
        files: ["server/game/cards/**/*.ts", "scripts/lki-codemod/fixtures/**/*.ts"],
        rules: {
            '@stylistic/newline-per-chained-call': ['error', { ignoreChainWithDepth: 4 }],
        }
    },
    ...(lkiSweptSets.length === 0 ? [] : [{
        // LKI migration, temporary: only in the sets the sweep has rewritten, until it has rewritten every set. The PR
        // that sweeps a set adds it to scripts/lki-codemod/sweptSets.json, which turns these on there; see "Sweeping
        // a set" in long-term-project-docs/lki-migration-guide.md.
        // Final form: deleted at C13 with this block; `'forceteki/prefer-exclude-self': 'error',` then joins the rules for `server/game/cards/**/*.ts` above.
        files: lkiSweptSets.map((set) => `server/game/cards/*_${set}/**/*.ts`),
        plugins: {
            forceteki: forcetekiPlugin
        },
        rules: {
            'forceteki/prefer-exclude-self': 'error',
        }
    }]),
    {
        // The production image installs only `dependencies` (npm ci --omit=dev), so anything server code imports
        // at runtime must be declared there, not only as a devDependency or reached through another package's
        // dependencies. Type-only imports are exempt because they're erased at compile time.
        files: ["server/**/*.ts", "server/**/*.js"],
        rules: {
            "import-x/no-extraneous-dependencies": ["error", { devDependencies: false }],
        }
    },
    {
        // The card image tool runs on a developer machine or in a GitHub Action, never in the production image, so its
        // packages (sharp, the STS client) are devDependencies. Nothing else in server/ may import it, or the server
        // would load packages the image doesn't have.
        files: ["server/scripts/cardImages/**/*.ts"],
        rules: {
            "import-x/no-extraneous-dependencies": ["error", { devDependencies: true }],
        }
    },
    {
        files: ["server/**/*.ts", "server/**/*.js"],
        ignores: ["server/scripts/cardImages/**"],
        rules: {
            "import-x/no-restricted-paths": ["error", {
                zones: [{
                    target: "./server",
                    from: "./server/scripts/cardImages",
                    message: "server/scripts/cardImages is a developer tool whose packages aren't in the production image.",
                }],
            }],
        }
    },
    {
        // The card data patches are tables keyed by card internal name, most of which need quotes ('han-solo#…').
        // Quote every key of a table when any key needs it, so a one-word name ('wanted') reads like the rest.
        files: ["card-data/patches/**/*.ts"],
        rules: {
            "@stylistic/quote-props": ["error", "consistent-as-needed"],
        }
    }
);
