#!/bin/bash
# This script starts the development servers for both the CMS and the builder.

# Start the CMS (Strapi) in the background
echo "Starting Strapi CMS in development mode..."
cd cms
npm install
npm run develop &
cd ..

# Start the Builder (Astro) in the foreground
echo "Starting Astro builder in development mode..."
cd builder
npm install
npm run dev
cd ..

# Wait for all background processes to finish
wait
