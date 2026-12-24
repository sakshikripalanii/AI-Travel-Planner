#!/usr/bin/env bash
# Run once, inside the project folder, before any other git commits.
set -e
[ -d .git ] && { echo "Git repo already exists, stopping."; exit 1; }
git init -b main
c() { msg=$1; shift; git add "$@"; git commit -m "$msg"; }
c "chore: set up Next.js project" package.json .gitignore .env.example app/layout.js
[ -f package-lock.json ] && c "chore: add lockfile" package-lock.json
c "feat: add itinerary API using OpenAI structured outputs" app/api/plan/route.js
c "feat: add trip planner UI with map and saved trips" app/page.js
c "style: add responsive layout" app/globals.css
c "docs: add README and architecture notes" README.md docs screenshots/.gitkeep
echo "Done. Now add your GitHub remote and push."
