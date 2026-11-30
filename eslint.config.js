import js from '@eslint/js';
import globals from 'globals';

/**
 * The linter is the build gate for mistakes the bundler cannot see. `no-undef`
 * catches a helper called without being imported (the 1.8.3 `logWarn`
 * fallback crash); the rest of the recommended set and the rules below catch
 * dead code, shadowing, unreachable branches and the usual range of runtime
 * typos. Any violation fails `npm run build` and `npm run ci`.
 */

const rules = {
  ...js.configs.recommended.rules,

  // Correctness: names that resolve to the wrong thing or not at all.
  'no-unused-vars': ['error', { argsIgnorePattern: '^_', caughtErrors: 'none' }],
  eqeqeq: ['error', 'smart'],
  'no-shadow': 'error',
  'no-use-before-define': ['error', { functions: false, classes: true, variables: true }],
  'no-redeclare': 'error',
  'no-duplicate-imports': 'error',
  'no-return-assign': 'error',
  'no-self-compare': 'error',
  'no-throw-literal': 'error',
  'no-unmodified-loop-condition': 'error',
  'use-isnan': 'error',
  'valid-typeof': 'error',

  // Dead or misleading code.
  'no-var': 'error',
  'prefer-const': ['error', { destructuring: 'all' }],
  'no-useless-catch': 'error',
  'no-useless-return': 'error',
  'no-else-return': 'error',
  'no-template-curly-in-string': 'error',

  // Promises and async code.
  'no-async-promise-executor': 'error',
  'no-promise-executor-return': 'error',
  'no-return-await': 'error',

  // Unsafe or obsolete APIs.
  'no-eval': 'error',
  'no-implied-eval': 'error',
  'no-new-func': 'error',
  'no-script-url': 'error',
  'no-prototype-builtins': 'error',
};

const userscript = {
  GM_download: 'readonly',
  GM_info: 'readonly',
  GM_setClipboard: 'readonly',
  GM_xmlhttpRequest: 'readonly',
  unsafeWindow: 'readonly',
};

export default [
  {
    files: ['src/**/*.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: { ...globals.browser, ...userscript },
    },
    rules,
  },
  {
    files: ['test/**/*.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: globals.node,
    },
    rules,
  },
  {
    files: ['scripts/**/*.mjs', 'vite.config.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: globals.node,
    },
    rules,
  },
];
