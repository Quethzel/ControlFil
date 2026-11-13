import { formLoad, saveForm, inlineCatalog } from '#lib/server/filaments/form.js';
import type { PageServerLoad, Actions } from './$types';
export const load: PageServerLoad = ({ params }) => formLoad(params.code);
export const actions: Actions = { save: (e) => saveForm(e, e.params.code), catalog: inlineCatalog };
