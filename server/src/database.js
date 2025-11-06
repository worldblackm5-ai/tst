import { db } from '../db.js';
import * as schema from '../../shared/schema.js';
import { eq, and, sql } from 'drizzle-orm';

// Export the Drizzle database instance
export default db;

// Export schema for easy access
export { schema };

// Export helper functions for backward compatibility
export const prepare = (query) => ({
  get: async (...params) => {
    // This is a placeholder for backward compatibility
    // The actual implementation will need to be done in index.js
    throw new Error('Direct SQL queries not supported. Use Drizzle ORM.');
  },
  all: async (...params) => {
    throw new Error('Direct SQL queries not supported. Use Drizzle ORM.');
  },
  run: async (...params) => {
    throw new Error('Direct SQL queries not supported. Use Drizzle ORM.');
  },
});

export const exec = () => {
  // No need to create tables, they're already created via Drizzle migrations
};
