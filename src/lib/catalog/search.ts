import { z } from 'zod';
import { hexSchema } from '../schemas/filament.js';
import { colorDistance, hexToOklab } from './color.js';

export type Filament = {
	code: string;
	colorName: string;
	hexColor: string;
	externalId: string | null;
	printTempMinC: number | null;
	printTempMaxC: number | null;
	dryingTempC: number | null;
	dryingHours: number | null;
	available: boolean;
	notes: string | null;
	createdAt: number;
	updatedAt: number;
	manufacturer: string;
	family: string;
	material: string;
	finish: string;
};

type CatalogOption<Id> = { id: Id; name: string };
export type CatalogOptions<Id = string | number> = {
	manufacturers: CatalogOption<Id>[];
	families: CatalogOption<Id>[];
	materials: CatalogOption<Id>[];
	finishes: CatalogOption<Id>[];
};

export const casefold = (value: string) => value.normalize('NFC').trim().toLocaleLowerCase('es');
export const pageSize = 12;
export type CatalogView = 'grid' | 'table' | 'carousel';

export function parseCatalogQuery<Id extends string | number>(
	params: URLSearchParams,
	parseId: (value: string) => Id | undefined
) {
	const ids = (key: string) => [
		...new Set(
			params
				.getAll(key)
				.map(parseId)
				.filter((id) => id !== undefined)
		)
	];
	const color = params.get('color')?.trim() || '';
	const hex = color ? hexSchema.safeParse(color) : null;
	const sort = z.enum(['recent', 'name', 'code']).catch('recent').parse(params.get('sort'));
	const rawView = params.get('view');
	const explicitView: CatalogView | null =
		rawView === 'table' || rawView === 'grid' || rawView === 'carousel' ? rawView : null;
	return {
		q: (params.get('q') || '').trim().slice(0, 200),
		manufacturer: ids('manufacturer'),
		family: ids('family'),
		material: ids('material'),
		finish: ids('finish'),
		available: [...new Set(params.getAll('available').filter((v) => v === '1' || v === '0'))],
		color: hex?.success ? hex.data : '',
		colorInput: color,
		colorError: hex && !hex.success ? 'Usa un HEX válido, por ejemplo #A5B9AC.' : '',
		sort,
		view: explicitView ?? ('grid' as CatalogView),
		explicitView,
		page: Math.max(1, Math.min(1000000, Number(params.get('page')) || 1))
	};
}

export function resolveCatalogView(
	query: Pick<CatalogQuery, 'view' | 'explicitView'>,
	isMobile: boolean
): CatalogView {
	if (isMobile) {
		return query.explicitView === 'grid' ? 'grid' : 'carousel';
	}
	return query.explicitView === 'table' ? 'table' : 'grid';
}

export type CatalogQuery<Id extends string | number = string | number> = ReturnType<
	typeof parseCatalogQuery<Id>
>;

const byCode = (a: Filament, b: Filament) => Number(a.code.slice(4)) - Number(b.code.slice(4));

export function paginateCatalog(rows: Filament[], query: CatalogQuery) {
	let ordered: Filament[];
	if (query.color) {
		const target = hexToOklab(query.color);
		ordered = rows
			.map((row) => ({ ...row, distance: colorDistance(target, hexToOklab(row.hexColor)) }))
			.sort((a, b) => a.distance - b.distance || byCode(a, b));
	} else {
		ordered = rows.toSorted((a, b) =>
			query.sort === 'name'
				? a.colorName.localeCompare(b.colorName, 'es') || byCode(a, b)
				: query.sort === 'code'
					? byCode(a, b)
					: b.createdAt - a.createdAt || -byCode(a, b)
		);
	}
	const total = ordered.length;
	const pages = Math.max(1, Math.ceil(total / pageSize));
	const page = Math.min(Math.trunc(query.page), pages);
	return {
		items: ordered.slice((page - 1) * pageSize, page * pageSize),
		allItems: ordered,
		total,
		page,
		pages
	};
}

export type CatalogPage = ReturnType<typeof paginateCatalog>;
