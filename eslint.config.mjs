import { defineConfig, globalIgnores } from 'eslint/config';
import nextCoreWebVitals from 'eslint-config-next/core-web-vitals';
import jsxA11y from 'eslint-plugin-jsx-a11y';

export default defineConfig([
  ...nextCoreWebVitals,
  {
    files: ['**/*.{js,jsx,ts,tsx}'],
    rules: {
      ...jsxA11y.configs.recommended.rules,
      // The latest eslint-config-next enables React Compiler diagnostics that
      // were not part of the project's legacy lint setup. Keep the established
      // hook ordering and dependency checks without treating application state
      // patterns and existing libraries as compiler errors.
      'react-hooks/incompatible-library': 'off',
      'react-hooks/immutability': 'off',
      'react-hooks/preserve-manual-memoization': 'off',
      'react-hooks/purity': 'off',
      'react-hooks/refs': 'off',
      'react-hooks/set-state-in-effect': 'off',
      'react-hooks/static-components': 'off',
      'jsx-a11y/no-noninteractive-element-interactions': 'off',
      'jsx-a11y/no-noninteractive-tabindex': 'off',
      'jsx-a11y/click-events-have-key-events': 'off',
      '@next/next/no-img-element': 'off',
    },
  },
  {
    files: ['e2e/fixtures/**/*.ts'],
    rules: {
      // Playwright's fixture `use()` callback is unrelated to React hooks.
      'react-hooks/rules-of-hooks': 'off',
    },
  },
  globalIgnores(['.next/**', 'out/**', 'build/**', 'next-env.d.ts']),
]);
