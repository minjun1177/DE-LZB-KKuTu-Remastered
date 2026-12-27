import js from '@eslint/js';
import globals from 'globals';

const modernSyntax = {
	'arrow-body-style': 'error',
	// Handlers list the parameters they receive even when they ignore some.
	'no-unused-vars': [ 'error', { args: 'none', caughtErrors: 'none' } ],
	'no-var': 'error',
	'object-shorthand': 'error',
	'prefer-arrow-callback': 'error',
	'prefer-const': [ 'error', { destructuring: 'all' } ],
	'prefer-rest-params': 'error',
	'prefer-spread': 'error',
	'prefer-template': 'error'
};

export default [
	{ ignores: [ 'Web/public/**', 'node_modules/**' ] },
	js.configs.recommended,
	{
		files: [ '**/*.js' ],
		ignores: [ 'Web/lib/**' ],
		languageOptions: { globals: globals.node },
		rules: modernSyntax
	}
];
