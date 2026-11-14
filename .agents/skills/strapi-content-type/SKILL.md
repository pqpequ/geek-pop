---
name: strapi-content-type
description: >-
  Guide the creation and modification of Strapi v5 content types, schemas, components, and controllers in `cms/`.
  Use this skill when adding or editing data models for articles, categories, authors, or shared components.
---

# Strapi Content Type Workflow

This skill explains how to structure Strapi content types and components in this repository.

## Directory Layout
- **API Content Types**: `cms/src/api/<singular-name>/content-types/<singular-name>/schema.json`
- **Controllers**: `cms/src/api/<singular-name>/controllers/<singular-name>.ts`
- **Routes**: `cms/src/api/<singular-name>/routes/<singular-name>.ts`
- **Services**: `cms/src/api/<singular-name>/services/<singular-name>.ts`
- **Components**: `cms/src/components/<category>/<component-name>.json`

## Creating / Editing a Content Type
1. Define the schema in `schema.json`:
   ```json
   {
     "kind": "collectionType",
     "collectionName": "articles",
     "info": {
       "singularName": "article",
       "pluralName": "articles",
       "displayName": "Article"
     },
     "options": {
       "draftAndPublish": true
     },
     "attributes": {
       "title": { "type": "string", "required": true }
     }
   }
   ```
2. Re-generate Strapi types:
   ```bash
   cd cms && npm run build
   ```
3. Update frontend typing in `builder/src/` to match any newly created fields.

