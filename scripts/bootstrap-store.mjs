import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const projectRef = "fuocrgfqpawyiudxzzhk";
const password = process.env.SUPABASE_DB_PASSWORD;
const connectionString = process.env.SUPABASE_DB_URL
  ?? (password
    ? `postgresql://postgres.${projectRef}:${encodeURIComponent(password)}@aws-0-ap-northeast-2.pooler.supabase.com:6543/postgres`
    : "");

if (!connectionString) {
  console.error("SUPABASE_DB_PASSWORD 또는 SUPABASE_DB_URL 환경 변수가 필요합니다.");
  process.exit(1);
}

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const sql = await fs.readFile(path.join(root, "supabase", "schema.sql"), "utf8");
const client = new pg.Client({ connectionString, ssl: { rejectUnauthorized: false } });

try {
  await client.connect();
  await client.query(sql);
  console.log("접수 저장 테이블과 권한을 적용했습니다.");
} finally {
  await client.end();
}
