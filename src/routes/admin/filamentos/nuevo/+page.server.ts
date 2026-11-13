import { formLoad, saveForm, inlineCatalog } from '#lib/server/filaments/form.js';
export const load = () => formLoad();
export const actions = { save: saveForm, catalog: inlineCatalog };
