import pg from "pg";

export async function runOnServer(connectionString: string | undefined, statement: string) {
  const client = new pg.Client({ connectionString });
  await client.connect();
  try {
    await client.query(statement);
  } finally {
    await client.end();
  }
}
