import { openDatabase, migrateDatabase } from '../src/lib/server/db/connection.js';
import { issuePasswordReset } from '../src/lib/server/auth/service.js';
const c = openDatabase(process.env.DATABASE_PATH || './data/controlfil.db');
try {
	migrateDatabase(c);
	const token = issuePasswordReset(c);
	const origin = process.env.SETUP_ORIGIN || 'http://localhost:5173';
	console.log(
		`Abre este enlace privado antes de 30 minutos:\n${origin}/admin/reset-password?token=${token}\nNo lo compartas. Al guardar la nueva contraseña se cerrarán todas las sesiones. Tus filamentos se conservarán.`
	);
} finally {
	c.close();
}
