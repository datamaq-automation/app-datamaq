module.exports = {
  root: true,
  env: {
    browser: true,
    es2022: true,
    node: true,
  },
  extends: [
    'eslint:recommended',
    'plugin:@typescript-eslint/recommended',
    'plugin:vue/vue3-recommended',
    'prettier',
  ],
  plugins: ['tailwindcss'],
  parser: 'vue-eslint-parser',
  parserOptions: {
    parser: '@typescript-eslint/parser',
    ecmaVersion: 'latest',
    sourceType: 'module',
    extraFileExtensions: ['.vue'],
  },
  rules: {
    '@typescript-eslint/no-explicit-any': 'error',
    '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    'vue/multi-word-component-names': 'off',
    'tailwindcss/no-contradicting-classname': 'error',
  },
  overrides: [
    {
      files: ['tests/**/*.test.ts'],
      rules: {
        'vue/one-component-per-file': 'off',
      },
    },
  ],
  ignorePatterns: ['node_modules', 'dist', 'coverage', '*.mjs'],
  settings: {
    tailwindcss: {
      // Provide the loaded config object so the plugin / workers don't need to
      // resolve the default config path inside their worker context.
      config: require('./tailwind.config.cjs'),
    },
  },
}
