#!/bin/bash
# Exit on error
set -e

echo "Starting local PostgreSQL database container..."
docker-compose up -d

echo "Waiting for database to be ready..."
# Simple check for PostgreSQL readiness
max_retries=30
counter=0
until docker exec raksha_patel_postgres pg_isready -U postgres >/dev/null 2>&1 || [ $counter -eq $max_retries ]; do
  sleep 1
  counter=$((counter+1))
done

if [ $counter -eq $max_retries ]; then
  echo "Error: Database failed to start in time."
  exit 1
fi

echo "Database is ready!"

echo "Running Prisma migrations..."
npx prisma migrate dev --name init

echo "Generating Prisma client..."
npx prisma generate

echo "Seeding the database..."
npx prisma db seed

echo "Database setup completed successfully!"
