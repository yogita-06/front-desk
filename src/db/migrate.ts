import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import postgres from "postgres";

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required to run migrations.");
  }

  const sql = postgres(databaseUrl, { ssl: "require", max: 1 });
  const drizzleDir = path.resolve(process.cwd(), "drizzle");

  const migrationFiles = ["0000_initial_schema.sql", "0001_constraints_functions_roles.sql"];

  for (const file of migrationFiles) {
    const filePath = path.join(drizzleDir, file);
    if (!fs.existsSync(filePath)) continue;
    const raw = fs.readFileSync(filePath, "utf8");

    if (file === "0000_initial_schema.sql") {
      // Execute Drizzle statements idempotently by splitting on statement-breakpoint
      const statements = raw
        .split("--> statement-breakpoint")
        .map((s) => s.trim())
        .filter(Boolean);

      for (const stmt of statements) {
        try {
          await sql.unsafe(stmt);
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          if (
            msg.includes("already exists") ||
            msg.includes("duplicate")
          ) {
            continue;
          }
          throw err;
        }
      }
      console.log(`Applied ${file} (${statements.length} statements)`);
    } else {
      await sql.unsafe(raw);
      console.log(`Applied ${file}`);
    }
  }

  const tables = await sql`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
    ORDER BY table_name;
  `;

  console.log(
    "Verified public tables:",
    tables.map((t) => t.table_name).join(", ")
  );

  await sql.end();
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
