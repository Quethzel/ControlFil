import { describe, expect, it } from 'vitest';
import { accountNavigationName } from './account.js';

describe('account navigation name', () => {
	it.each([
		[undefined, 'Cuenta'],
		['', 'Cuenta'],
		['   ', 'Cuenta'],
		['Juan', 'Juan'],
		['Juan Pérez', 'Juan Pérez'],
		['Juan Pérez García', 'Juan Pérez'],
		['Juan Carlos Pérez', 'Juan Carlos'],
		[' Juan   Carlos Pérez García ', 'Juan Pérez']
	])('formats %j as %j', (displayName, expected) => {
		expect(accountNavigationName(displayName)).toBe(expected);
	});
});
