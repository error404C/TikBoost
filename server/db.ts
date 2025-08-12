import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import * as schema from "@shared/schema";

// Create database connection based on environment
function createDatabase() {
  if (process.env.TURSO_DATABASE_URL && process.env.TURSO_AUTH_TOKEN) {
    // Turso configuration
    const client = createClient({
      url: process.env.TURSO_DATABASE_URL,
      authToken: process.env.TURSO_AUTH_TOKEN,
    });
    
    console.log('🗄️ Connected to Turso database');
    return drizzle(client, { schema });
  } else if (process.env.DATABASE_URL) {
    // Fallback to PostgreSQL (will need dynamic import in the actual usage)
    console.log('🗄️ Will connect to PostgreSQL database');
    return null; // Handle PostgreSQL connection elsewhere if needed
  } else {
    // Development fallback - use in-memory storage
    console.log('⚠️ No database configured - using in-memory storage');
    return null;
  }
}

export const db = createDatabase();
