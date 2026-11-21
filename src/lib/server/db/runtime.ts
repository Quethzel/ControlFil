const env = process.env;
import { openDatabase, type Connection } from './connection.js';

let connection: Connection | undefined;
export function getDatabase() {
	connection ??= openDatabase(env.DATABASE_PATH || './data/controlfil.db');
	return connection;
}
