import { execSync } from 'child_process';

// Create/reset the dedicated test database schema before the suite runs.
// `db push --force-reset` drops and recreates all tables (and the database if
// missing), giving every run a clean slate. Uses the test DATABASE_URL.
export default async function globalSetup(): Promise<void> {
  const url = 'mysql://root@localhost:3306/demo_service_app_test';
  execSync('npx prisma db push --skip-generate --force-reset', {
    stdio: 'inherit',
    env: { ...process.env, DATABASE_URL: url },
  });
}
