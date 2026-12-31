import type { CatalogOptions } from './search.js';

export const catalogKinds = ['manufacturers', 'families', 'materials', 'finishes'] as const;
export type CatalogKind = (typeof catalogKinds)[number];
export type CatalogId = string | number;
export type CatalogReferences<Id extends CatalogId = CatalogId> = Omit<
	CatalogOptions<Id>,
	'families'
> & {
	families: { id: Id; name: string; manufacturerId: Id }[];
};
type Entry = { id: CatalogId; name: string; uses: number };
export type ManagedCatalogs = Record<Exclude<CatalogKind, 'families'>, Entry[]> & {
	families: (Entry & { manufacturerId: CatalogId })[];
};
export type CatalogFeedback = { message: string; error?: boolean };
export type FilamentFormValues = {
	manufacturerId: string;
	familyId: string;
	materialId: string;
	finishId: string;
	colorName: string;
	hexColor: string;
	externalId: string;
	printTempMinC?: string;
	printTempMaxC?: string;
	dryingTempC?: string;
	dryingHours?: string;
	notes: string;
};
export type FilamentFeedback = {
	message?: string;
	errors?: Record<string, string>;
	duplicate?: string[];
	confirmation?: string;
};
