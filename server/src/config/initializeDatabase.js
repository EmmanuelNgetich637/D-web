import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { pool } from "./database.js";

const configDirectory = path.dirname(fileURLToPath(import.meta.url));

export async function initializeDatabase() {
  const schemaFiles = [
    "telegram.sql",
    "auth.sql",
  ];

  for (const file of schemaFiles) {
    const filePath = path.join(configDirectory, file);
    const sql = await readFile(filePath, "utf8");

    await pool.query(sql);

    console.log(`Database schema initialized: ${file}`);
  }
}
