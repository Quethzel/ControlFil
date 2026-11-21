import { openDatabase, migrateDatabase } from '../src/lib/server/db/connection.js';
const path = process.env.DATABASE_PATH || './data/controlfil.db';
const connection = openDatabase(path);
try {
	migrateDatabase(connection);
	console.log(`Migraciones aplicadas: ${path}`);
} finally {
	connection.close();
}
