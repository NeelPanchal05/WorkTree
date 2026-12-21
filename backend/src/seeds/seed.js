import { connectDB, disconnectDB } from '../config/db.js';
import { ROLES } from '../constants/roles.js';
import { User } from '../models/User.js';

const seedUsers = [
  {
    name: 'Admin User',
    email: 'admin@taskflow.dev',
    password: 'Password123!',
    role: ROLES.ADMIN,
  },
  {
    name: 'Project Manager',
    email: 'manager@taskflow.dev',
    password: 'Password123!',
    role: ROLES.MANAGER,
  },
  {
    name: 'Team Member',
    email: 'member@taskflow.dev',
    password: 'Password123!',
    role: ROLES.MEMBER,
  },
];

const runSeed = async () => {
  try {
    await connectDB();

    for (const account of seedUsers) {
      const existing = await User.findOne({ email: account.email });
      if (existing) {
        console.log(`Skipped (already exists): ${account.email} (${existing.role})`);
      } else {
        await User.create({ ...account, authProvider: 'local' });
        console.log(`Created: ${account.email} (${account.role})`);
      }
    }

    console.log('\nSeed complete. Default password for seeded accounts: Password123!');
  } catch (error) {
    console.error('Seed failed:', error.message);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
};

runSeed();