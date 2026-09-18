module.exports = {
  root: true,
  env: {
    node: true,
    browser: true,
  },
  extends: ['plugin:vue/vue3-recommended', 'eslint:recommended'],
  plugins: ['tailwindcss'],
  rules: {},
  settings: {
    tailwindcss: {
      config: './tailwind.config.js'
    }
  }
}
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
      // En tests de composables es idiomático montar varios componentes anfitriones
      // ad-hoc (defineComponent) dentro de un mismo archivo .test.ts — no son SFC de
      // producción, así que la regla de "un componente por archivo" no aplica aquí.
      files: ['tests/**/*.test.ts'],
      rules: {
        'vue/one-component-per-file': 'off',
      },
    },
  ],
  ignorePatterns: ['node_modules', 'dist', 'coverage', '*.mjs'],
}
