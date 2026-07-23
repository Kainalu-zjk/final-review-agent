import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  dbCredentials: {
    url:
      process.env.DATABASE_URL ??
      "postgresql://user:password@localhost:5432/final_review",
  },
  out: "./drizzle",
  schema: "./src/lib/db/schema.ts",
});
