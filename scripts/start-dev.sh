#!/bin/bash
echo "Starting PostgreSQL database container..."
docker-compose up -d

echo "Starting Next.js development server..."
npm run dev
