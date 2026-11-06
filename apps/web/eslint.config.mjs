import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

const mockRestriction = {
  group: ['@/features/*/mocks/**', '**/mocks/**'],
  message:
    'Read rental data through features/rentals/data/rentals.server, not directly from mocks.',
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/features/*/mocks/**', 'src/features/*/data/**'],
    rules: { 'no-restricted-imports': ['error', { patterns: [mockRestriction] }] },
  },
  {
    files: ['src/components/**/*.{ts,tsx}', 'src/lib/**/*.{ts,tsx}', 'src/config/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            mockRestriction,
            {
              group: ['@/features/**', '**/features/**'],
              message:
                'Shared UI, layout, config and utilities must not depend on features. Pass feature data through props.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/features/rentals/**/*.{ts,tsx}'],
    ignores: ['src/features/rentals/mocks/**', 'src/features/rentals/data/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            mockRestriction,
            {
              group: ['@/features/home/**', '**/features/home/**'],
              message:
                'The rentals feature must not depend on the home page. Home may compose rental components.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/components/ui/icons.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'ImportDeclaration[source.value="lucide-react"]',
          message:
            'Import icons from @/components/ui/icons so every page uses the shared icon set.',
        },
      ],
    },
  },
  globalIgnores([
    '.next/**',
    'out/**',
    'build/**',
    'next-env.d.ts',
    'public/media-preview/**',
    'public/media-preview-worker.js',
  ]),
]);

export default eslintConfig;
