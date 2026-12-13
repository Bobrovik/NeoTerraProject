export type ManualPageLink = {
  title: string
  path: string
}

export type ManualCategory = {
  id: string
  title: string
  summary: string
  pages: ManualPageLink[]
}

export const manualCategories: readonly ManualCategory[] = [
  {
    id: 'overview',
    title: 'Overview',
    summary: 'What Future City is, and how this manual is organized.',
    pages: [{ title: 'Home', path: 'index.md' }],
  },
  {
    id: 'getting-started',
    title: 'Getting Started',
    summary: 'Install Node 22, start the dev server, and open the planet, a city, and the catalog.',
    pages: [
      { title: 'Introduction', path: 'getting-started/introduction.md' },
      { title: 'Installation', path: 'getting-started/installation.md' },
      { title: 'Setup', path: 'getting-started/setup.md' },
      { title: 'First steps', path: 'getting-started/first-steps.md' },
    ],
  },
  {
    id: 'architecture',
    title: 'Application Architecture',
    summary: 'Layers, startup, the city snapshot, and the separate catalog file.',
    pages: [
      { title: 'Overview', path: 'architecture/overview.md' },
      { title: 'Project structure', path: 'architecture/project-structure.md' },
      { title: 'Application lifecycle', path: 'architecture/application-lifecycle.md' },
      { title: 'Systems', path: 'architecture/system-architecture.md' },
      { title: 'Data flow', path: 'architecture/data-flow.md' },
      { title: 'Core systems map', path: 'core-systems/overview.md' },
    ],
  },
  {
    id: 'planet',
    title: 'Planet System',
    summary: 'Globe, day and night, layers, status, intelligence, and world time.',
    pages: [{ title: 'Planet', path: 'core-systems/planet.md' }],
  },
  {
    id: 'city',
    title: 'City System',
    summary: 'Objects, roads, flows, the viewer, and the editor.',
    pages: [{ title: 'City model', path: 'core-systems/city.md' }],
  },
  {
    id: 'catalog',
    title: 'Resource Catalog',
    summary: 'Cards, links, the built-in library, and partial overrides.',
    pages: [{ title: 'Resource catalog', path: 'core-systems/resource-catalog.md' }],
  },
  {
    id: 'quantity',
    title: 'Quantity System',
    summary: 'Dimensions, units, and measurements on a card.',
    pages: [{ title: 'Quantity library', path: 'core-systems/quantity-library.md' }],
  },
  {
    id: 'domain',
    title: 'Domain and Data Model',
    summary: 'Pure functions, demo records, storage adapters, and feed loaders.',
    pages: [
      { title: 'Domain', path: 'modules/domain.md' },
      { title: 'Data', path: 'modules/data.md' },
      { title: 'Documents and tasks', path: 'core-systems/documents-and-tasks.md' },
    ],
  },
  {
    id: 'three',
    title: '3D Visualization',
    summary: 'The globe shader, city meshes, and flow lines.',
    pages: [{ title: '3D', path: 'modules/three.md' }],
  },
  {
    id: 'shell',
    title: 'Application Shell',
    summary: 'Routes, the header, and shared controls.',
    pages: [
      { title: 'Features', path: 'modules/features.md' },
      { title: 'Shell and shared UI', path: 'modules/app-and-shared.md' },
    ],
  },
  {
    id: 'workflows',
    title: 'Workflows',
    summary: 'Steps for the planet, a city edit, and the catalog.',
    pages: [
      { title: 'Explore the planet', path: 'workflows/explore-planet.md' },
      { title: 'Edit a city', path: 'workflows/edit-city.md' },
      { title: 'Work in the catalog', path: 'workflows/catalog-cards.md' },
    ],
  },
  {
    id: 'configuration',
    title: 'Configuration',
    summary: 'Browser keys, Vite feed forwards, and the map style variable.',
    pages: [
      { title: 'Browser storage', path: 'configuration/browser-storage.md' },
      { title: 'Feed forwards', path: 'configuration/vite-feeds.md' },
      { title: 'Environment', path: 'configuration/environment.md' },
    ],
  },
  {
    id: 'development',
    title: 'Development',
    summary: 'Build, tests, debugging, this manual, and contribution rules.',
    pages: [
      { title: 'Build', path: 'development/build-process.md' },
      { title: 'Tests', path: 'development/testing.md' },
      { title: 'Debugging', path: 'development/debugging.md' },
      { title: 'This manual', path: 'development/documentation.md' },
      { title: 'Contributing', path: 'development/contributing.md' },
    ],
  },
  {
    id: 'troubleshooting',
    title: 'Troubleshooting',
    summary: 'Node 18, empty feeds, catalog versions, and the map worker.',
    pages: [{ title: 'Common issues', path: 'troubleshooting/common-issues.md' }],
  },
  {
    id: 'city-development',
    title: 'City development',
    summary: 'What the city prototype does today, and the proposed path toward a data-driven city. Proposals are marked as proposals.',
    pages: [
      { title: 'Audit', path: 'city-development/audit.md' },
      { title: 'Proposed architecture', path: 'city-development/target-architecture.md' },
      { title: 'Circular city plan', path: 'city-development/circular-plan.md' },
      { title: 'Resource system proposal', path: 'city-development/resource-system.md' },
      { title: 'Editor workspace', path: 'city-development/editor-workspace.md' },
      { title: 'Roadmap', path: 'city-development/roadmap.md' },
    ],
  },
  {
    id: 'reference',
    title: 'Reference',
    summary: 'Routes, the glossary, and the manual changelog.',
    pages: [
      { title: 'Routes', path: 'reference/routes.md' },
      { title: 'Glossary', path: 'reference/glossary.md' },
      { title: 'Changelog', path: 'changelog.md' },
    ],
  },
  {
    id: 'earlier',
    title: 'Earlier notes',
    summary: 'Notes written before this manual. The source and the pages above win when they disagree.',
    pages: [
      { title: 'Architecture sketch', path: 'ARCHITECTURE.md' },
      { title: 'Data model note', path: 'DATA_MODEL.md' },
      { title: 'Decisions', path: 'DECISIONS.md' },
      { title: 'Roadmap', path: 'ROADMAP.md' },
      { title: 'Cities in Russian', path: 'ru/города.md' },
    ],
  },
]

export const quickAccess: readonly ManualPageLink[] = [
  { title: 'Getting Started', path: 'getting-started/introduction.md' },
  { title: 'Architecture Overview', path: 'architecture/overview.md' },
  { title: 'Planet System', path: 'core-systems/planet.md' },
  { title: 'City System', path: 'core-systems/city.md' },
  { title: 'Resource Catalog', path: 'core-systems/resource-catalog.md' },
  { title: 'Development Guide', path: 'development/build-process.md' },
]

export function allManualPaths(): string[] {
  return manualCategories.flatMap((category) => category.pages.map((page) => page.path))
}

export function findManualPage(path: string): { category: ManualCategory; page: ManualPageLink; index: number } | undefined {
  const pages = allManualPaths()
  const index = pages.indexOf(path)
  if (index < 0) {
    return undefined
  }
  for (const category of manualCategories) {
    const page = category.pages.find((item) => item.path === path)
    if (page) {
      return { category, page, index }
    }
  }
  return undefined
}

export function manualNeighbors(path: string): { previous?: ManualPageLink; next?: ManualPageLink } {
  const flat = manualCategories.flatMap((category) => category.pages)
  const index = flat.findIndex((page) => page.path === path)
  if (index < 0) {
    return {}
  }
  return {
    previous: index > 0 ? flat[index - 1] : undefined,
    next: index < flat.length - 1 ? flat[index + 1] : undefined,
  }
}

export function guideHref(path: string, hash = ''): string {
  const without = path.replace(/\.md$/, '')
  const encoded = without.split('/').map((part) => encodeURIComponent(part)).join('/')
  return `/documents/guide/${encoded}${hash}`
}
