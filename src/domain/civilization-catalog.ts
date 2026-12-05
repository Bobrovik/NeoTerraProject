import { civilizationTaxonomy } from './civilization-taxonomy'
import { builtinCatalogLinks, builtinResourceIds, builtinResources, builtinToCard, type BuiltinResource } from './civilization-resources'
import { linkEnds } from './resource-network'
import { applyCardPatch, type CatalogCard, type CatalogCardPatch, type CatalogLink, type ResourceCatalog } from './resource-catalog'

const builtinLinks = builtinCatalogLinks()

const scalarKeys = ['name', 'nameRu', 'category', 'subcategory', 'summary', 'resourceClass', 'civilization', 'verification', 'status', 'scarcity', 'priority'] as const

export function isBuiltinResource(id: string): boolean {
  return builtinResourceIds.has(id)
}

export function builtinResource(id: string): BuiltinResource | undefined {
  return builtinResources.find((record) => record.id === id)
}

export function presentResourceCatalog(stored: ResourceCatalog): ResourceCatalog {
  const userIds = new Set(stored.cards.map((card) => card.id))
  const patches = new Map((stored.overrides ?? []).map((patch) => [patch.id, patch]))
  const cards = builtinResources.flatMap((record) => {
    if (userIds.has(record.id)) {
      return []
    }
    const base = builtinToCard(record)
    const patch = patches.get(record.id)
    return [patch ? applyCardPatch(base, patch) : base]
  })
  const presentedIds = new Set([...cards, ...stored.cards].map((card) => card.id))
  const links = builtinLinks.filter((link) => {
    const ends = linkEnds(link)
    return presentedIds.has(ends.fromId) && presentedIds.has(ends.toId)
  })
  return {
    version: stored.version,
    cards: [...cards, ...stored.cards],
    links: [...links, ...stored.links],
    overrides: stored.overrides,
  }
}

export function saveBuiltinOverride(stored: ResourceCatalog, patch: CatalogCardPatch): ResourceCatalog {
  const rest = (stored.overrides ?? []).filter((item) => item.id !== patch.id)
  const changed = Object.keys(patch).some((key) => key !== 'id')
  const overrides = changed ? [...rest, patch] : rest
  return { ...stored, cards: stored.cards, overrides: overrides.length > 0 ? overrides : undefined }
}

export function clearBuiltinOverride(stored: ResourceCatalog, id: string): ResourceCatalog {
  const overrides = (stored.overrides ?? []).filter((item) => item.id !== id)
  return { ...stored, cards: stored.cards, overrides: overrides.length > 0 ? overrides : undefined }
}

export function builtinPatchFromCard(base: CatalogCard, next: CatalogCard): CatalogCardPatch {
  const patch: CatalogCardPatch = { id: base.id }
  for (const key of scalarKeys) {
    if ((next[key] ?? undefined) !== (base[key] ?? undefined)) {
      Object.assign(patch, { [key]: next[key] })
    }
  }
  if (!sameStrings(base.applications, next.applications)) {
    patch.applications = next.applications ?? []
  }
  if (JSON.stringify(base.quantities) !== JSON.stringify(next.quantities) || JSON.stringify(base.evidence) !== JSON.stringify(next.evidence)) {
    patch.quantities = next.quantities
    patch.evidence = next.evidence
  }
  return patch
}

export function validateBuiltinLibrary(records: readonly BuiltinResource[] = builtinResources, links: readonly CatalogLink[] = builtinLinks): string[] {
  const problems: string[] = []
  const ids = new Set<string>()
  const categories = new Set(civilizationTaxonomy.map((item) => item.id))
  const subcategories = new Set(civilizationTaxonomy.flatMap((item) => item.subcategories.map((sub) => `${item.id}/${sub.id}`)))
  for (const record of records) {
    if (ids.has(record.id)) {
      problems.push(`duplicate id ${record.id}`)
    }
    ids.add(record.id)
    if (!record.id.startsWith('resource:') || record.id !== record.id.trim()) {
      problems.push(`unstable id ${record.id}`)
    }
    if (!record.name.trim() || !record.nameRu.trim()) {
      problems.push(`missing name ${record.id}`)
    }
    if (!categories.has(record.category) || !subcategories.has(`${record.category}/${record.subcategory}`)) {
      problems.push(`bad taxonomy ${record.id}`)
    }
    if (record.civilization === 'future' && !record.summary.includes('not an installed technology')) {
      problems.push(`future record is not marked conceptual ${record.id}`)
    }
  }
  for (const link of links) {
    if (link.role !== 'related' && link.role !== 'depends-on') {
      problems.push(`unexpected built-in role ${link.id}`)
      continue
    }
    if (!ids.has(link.fromId) || !ids.has(link.toId)) {
      problems.push(`missing link target ${link.id}`)
    }
  }
  for (const record of records) {
    const card = builtinToCard(record)
    if (card.verification !== 'unverified' || card.quantities.length > 0 || card.evidence.length > 0) {
      problems.push(`built-in carries invented data ${record.id}`)
    }
  }
  return problems
}

function sameStrings(left: readonly string[] | undefined, right: readonly string[] | undefined): boolean {
  const a = left ?? []
  const b = right ?? []
  return a.length === b.length && a.every((item, index) => item === b[index])
}
