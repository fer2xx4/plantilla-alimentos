export const E2E_PORT = 3100;

export const E2E_ENV = {
  DATABASE_URL: "file:./e2e.db",
  AUTH_SECRET: "e2e-only-secret-with-more-than-32-characters",
  ADMIN_SEED_EMAIL: "admin@e2e.test",
  ADMIN_SEED_PASSWORD: "E2ePassword123!",
  STORAGE_PROVIDER: "local",
};
