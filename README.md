# Banannotate

A minimal, fast, embeddable, web-based image annotation tool inspired by tldraw's architecture.

## Phase 1: Core Store & Document Model ✅

Phase 1 implementation includes:

- ✅ Document schema with TypeScript types
- ✅ Reactive store with React integration (`useSyncExternalStore`)
- ✅ Image asset management and validation
- ✅ Page management operations
- ✅ Shape operations (add, update, delete)
- ✅ Selection management (multi-select)
- ✅ Camera operations

## Getting Started

```bash
# Install dependencies
npm install

# Start dev server
npm run dev

# Build for production
npm run build
```

## Project Structure

```
src/
  lib/
    store/
      types.ts          # Document schema types
      Store.ts          # BanannotateStore class
      useStore.ts       # React hook for store
      ImageAssets.ts    # Image upload & validation
  App.tsx              # Phase 1 test app
  main.tsx             # React entry point
```

## Testing Phase 1

The test app (`src/App.tsx`) demonstrates:

1. **Image Upload**: Upload PNG/JPG/WebP images to create pages
2. **Add Shapes**: Create circle shapes on pages
3. **Selection**: Click shapes to select/deselect (multi-select supported)
4. **Delete**: Delete selected shapes
5. **Page Navigation**: Navigate between multiple pages
6. **Annotation Toggle**: Toggle annotations visibility per page

## Next Steps

See `IMPLEMENTATION_PLAN.md` for the full implementation roadmap.

Phase 2 will add:
- Page management UI components
- Image upload flow with drag-and-drop
- Per-page annotation toggle UI

