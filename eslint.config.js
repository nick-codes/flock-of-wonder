import js from '@eslint/js';
import globals from 'globals';
export default [{ignores:['dist/**','.ssr/**','node_modules/**']},{...js.configs.recommended,files:['**/*.{js,mjs,jsx}'],languageOptions:{ecmaVersion:'latest',sourceType:'module',globals:{...globals.node,...globals.browser},parserOptions:{ecmaFeatures:{jsx:true}}},rules:{'no-unused-vars':['error',{varsIgnorePattern:'^[A-Z]',argsIgnorePattern:'^_'}]}}];
