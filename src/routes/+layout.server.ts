export function load({ locals }: { locals: App.Locals }) {
	return { admin: locals.admin };
}
