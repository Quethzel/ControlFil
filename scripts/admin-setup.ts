import { openDatabase, migrateDatabase } from '../src/lib/server/db/connection.js';
import { issueSetup } from '../src/lib/server/auth/service.js';
const c = openDatabase(process.env.DATABASE_PATH || './data/controlfil.db');
try {
	migrateDatabase(c);
	const token = issueSetup(c);
	const origin = process.env.SETUP_ORIGIN || 'http://localhost:5173';
	console.log(
		`Abre este enlace privado antes de 30 minutos:\n${origin}/admin/setup?token=${token}\nNo lo compartas. Solo permite crear la primera cuenta.`
	);
} finally {
	c.close();
}
