import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import astro from 'eslint-plugin-astro';
import reactHooks from 'eslint-plugin-react-hooks';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import prettierConfig from 'eslint-config-prettier';

const rootRelativePathRules = [
  {
    selector: 'JSXAttribute[name.name=/^(href|backHref)$/] > Literal[value=/^\\/(?!\\/)/]',
    message:
      'Do not hardcode root-relative paths. Wrap internal URLs with withBase() from @/lib/url.',
  },
  {
    selector: "AssignmentExpression[left.property.name='href'] > Literal[value=/^\\/(?!\\/)/]",
    message:
      'Do not assign hardcoded root-relative URLs to location.href. Use withBase() from @/lib/url.',
  },
  {
    selector: "Property[key.name='href'] > Literal[value=/^\\/(?!\\/)/]",
    message: 'Do not hardcode root-relative href values. Wrap them with withBase() from @/lib/url.',
  },
];

export default [
  {
    ignores: ['dist/', '.astro/', 'node_modules/'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...astro.configs.recommended,
  {
    files: ['**/*.mjs'],
    languageOptions: {
      globals: {
        console: 'readonly',
        process: 'readonly',
      },
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: {
      'react-hooks': reactHooks,
      'jsx-a11y': jsxA11y,
    },
    rules: {
      ...reactHooks.configs.flat.recommended.rules,
      ...jsxA11y.flatConfigs.recommended.rules,
      'no-restricted-syntax': ['error', ...rootRelativePathRules],
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  {
    files: ['src/**/*.astro'],
    rules: {
      'no-restricted-syntax': ['error', ...rootRelativePathRules],
    },
  },
  prettierConfig,
];
