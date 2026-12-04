import { database, initializeDatabase } from './db.mjs';
try {await initializeDatabase();console.log('Database schema and initial sample data are ready.');}
finally {await database.end();}
