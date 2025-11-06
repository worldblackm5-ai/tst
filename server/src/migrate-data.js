import Database from 'better-sqlite3';
import { db } from '../db.js';
import { users, userProfiles, subscriptions } from '../../shared/schema.js';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const sqliteDb = new Database(join(__dirname, '..', 'r4academy.db'));

async function migrateData() {
  console.log('Starting data migration from SQLite to PostgreSQL...');

  try {
    const sqliteUsers = sqliteDb.prepare('SELECT * FROM users').all();
    console.log(`Found ${sqliteUsers.length} users to migrate`);

    for (const user of sqliteUsers) {
      const [existingUser] = await db.select().from(users).where(users.email === user.email);
      
      if (!existingUser) {
        const [newUser] = await db.insert(users).values({
          name: user.name,
          email: user.email,
          passwordHash: user.password_hash,
          role: user.role || 'user',
        }).returning();

        console.log(`Migrated user: ${user.email}`);

        const sqliteProfile = sqliteDb.prepare('SELECT * FROM user_profiles WHERE user_id = ?').get(user.id);
        if (sqliteProfile) {
          await db.insert(userProfiles).values({
            userId: newUser.id,
            bio: sqliteProfile.bio,
            profileImageUrl: sqliteProfile.profile_image_url,
          });
          console.log(`  - Migrated profile for ${user.email}`);
        }

        const sqliteSub = sqliteDb.prepare('SELECT * FROM subscriptions WHERE user_id = ?').get(user.id);
        if (sqliteSub) {
          await db.insert(subscriptions).values({
            userId: newUser.id,
            stripeCustomerId: sqliteSub.stripe_customer_id,
            stripeSubscriptionId: sqliteSub.stripe_subscription_id,
            status: sqliteSub.status || 'inactive',
            planType: sqliteSub.plan_type,
            expiresAt: sqliteSub.expires_at ? new Date(sqliteSub.expires_at) : null,
          });
          console.log(`  - Migrated subscription for ${user.email}`);
        }
      } else {
        console.log(`User ${user.email} already exists, skipping`);
      }
    }

    console.log('Data migration completed successfully!');
  } catch (error) {
    console.error('Migration error:', error);
    throw error;
  }
}

migrateData().then(() => {
  console.log('Migration finished');
  process.exit(0);
}).catch((error) => {
  console.error('Migration failed:', error);
  process.exit(1);
});
