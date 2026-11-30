#!/usr/bin/env bash
set -e

PROJECT="neftis-515917"
REGION="us-central1"
SERVICE="geek-pop-cms"
SQL_FILE="cms/data/update-articles-blocks.sql"

if [ ! -f "$SQL_FILE" ]; then
  echo "Error: $SQL_FILE not found. Run cms/scripts/remigrate-with-inline-images.js first."
  exit 1
fi

echo "Connecting to Cloud Run service $SERVICE to apply article updates to Cloud SQL..."

# Read SQL content
SQL_CONTENT=$(cat "$SQL_FILE")

# Execute via gcloud run SSH
gcloud beta run services ssh "$SERVICE" \
  --project="$PROJECT" \
  --region="$REGION" \
  -- "export \$(xargs -0 -a /proc/1/environ) && node -e \"
const { Client } = require('pg');
const client = new Client({
  host: process.env.DATABASE_HOST,
  port: process.env.DATABASE_PORT,
  database: process.env.DATABASE_NAME,
  user: process.env.DATABASE_USERNAME,
  password: process.env.DATABASE_PASSWORD
});
async function run() {
  await client.connect();
  console.log('Connected to Cloud SQL PostgreSQL');
  const sql = Buffer.from('$SQL_CONTENT').toString('utf8');
  await client.query(sql);
  console.log('Successfully updated article blocks in database!');
  await client.end();
}
run().catch(err => {
  console.error('Database update error:', err);
  process.exit(1);
});
\""

echo "Database sync complete."
