import { describe, expect, it } from 'vitest';
import { colorDistance, hexToOklab } from './color.js';

describe('referencias OKLab', () => {
	it('convierte negro, blanco y rojo según las matrices publicadas', () => {
		expect(hexToOklab('#000000')).toEqual([0, 0, 0]);
		const white = hexToOklab('#FFFFFF'),
			red = hexToOklab('#FF0000');
		expect(white[0]).toBeCloseTo(1, 6);
		expect(white[1]).toBeCloseTo(0, 6);
		expect(white[2]).toBeCloseTo(0, 6);
		expect(red[0]).toBeCloseTo(0.627955, 5);
		expect(red[1]).toBeCloseTo(0.224863, 5);
		expect(red[2]).toBeCloseTo(0.125846, 5);
		expect(colorDistance(red, red)).toBe(0);
	});
});
