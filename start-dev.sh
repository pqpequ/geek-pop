#!/bin/bash
# This script starts the development servers for both the CMS and the builder.

# Ensure Node & npm from user nvm environment are in PATH
export PATH="/home/mariano/.config/nvm/versions/node/v24.11.1/bin:$PATH"

# Start the CMS (Strapi) in the background
echo "Starting Strapi CMS in development mode..."
cd cms
npm run develop &
cd ..

# Start the Builder (Astro) in the foreground
echo "Starting Astro builder in development mode..."
cd builder
npm run dev
cd ..

# Wait for all background processes to finish
wait
