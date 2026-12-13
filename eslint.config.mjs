import parser from '@typescript-eslint/parser';
import typescript from '@typescript-eslint/eslint-plugin';

export default [{
  files: ['**/*.{ts,mts}'],
  languageOptions: { parser },
  plugins: { '@typescript-eslint': typescript },
  rules: {
    ...typescript.configs.recommended.rules,
    'no-debugger': 'error',
    'no-duplicate-imports': ['error', { allowSeparateTypeImports: true }],
    'no-unreachable': 'error',
    'prefer-const': 'error',
    '@typescript-eslint/no-explicit-any': 'off', // Nest providers and generic query builders
    '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
  },
}];
