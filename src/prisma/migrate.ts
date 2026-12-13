import "dotenv/config";
import { createPostgresControlClient } from "@prisma/orm-postgres/control";
import contractJson from "./generated/contract.json" with { type: "json" };

const connection = process.env.DATABASE_URL;
if (!connection) {
  throw new Error("DATABASE_URL is not set");
}

const client = createPostgresControlClient({ connection });

try {
  await client.connect();
  const result = await client.migrate({
    invocation: {
      cwd: process.cwd(),
      configPath: "prisma.config.ts",
      dbGiven: true,
    },
    contract: contractJson,
    migrationsDir: "./migrations",
  });

  if (!result.ok) {
    console.error("Migration failed:", result.failure);
    process.exit(1);
  }

  console.log(
    `Migrations applied: ${result.value.migrationsApplied} (${result.value.summary})`,
  );
} finally {
  await client.close();
}
