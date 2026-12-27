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

/** Rules for the scripts in Web/lib. test/client.test.js applies them to the joined game client. */
export const browserConfig = [
	js.configs.recommended,
	{
		languageOptions: {
			sourceType: 'script',
			globals: { ...globals.browser, $: 'readonly', jQuery: 'readonly', L: 'writable', global: 'writable' }
		},
		rules: modernSyntax
	}
];

export default [
	// The files of the game client share one scope and mean nothing on their own.
	{ ignores: [ 'Web/public/**', 'Web/lib/kkutu/**', 'node_modules/**' ] },
	js.configs.recommended,
	{
		files: [ '**/*.js' ],
		ignores: [ 'Web/lib/**' ],
		languageOptions: { globals: globals.node },
		rules: modernSyntax
	},
	...browserConfig.map((config) => ({ ...config, files: [ 'Web/lib/*.js' ] }))
];
