import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';

export interface IndexedIndiaSurname {
  id: string;
  surname: string;
  sources: string[];
  regionHints: string[];
  summary: string;
  wikiUrl: string;
}

export interface IndexedIndiaCast {
  id: string;
  name: string;
  groupTypes: string[];
  regionHints: string[];
  summary: string;
  wikiUrl: string;
}

const QuerySchema = z.object({
  q: z.string().max(120).optional().default(''),
  filter: z.string().max(120).optional().default('ALL'),
  page: z.coerce.number().int().min(1).max(500).optional().default(1),
  limit: z.coerce.number().int().min(1).max(60).optional().default(24),
});

function resolveDataFile(filename: string): string | null {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const candidates = [
    path.resolve(here, '../../data', filename),
    path.resolve(process.cwd(), 'data', filename),
    path.resolve(process.cwd(), 'services/api/data', filename),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

function loadJsonArray<T>(filename: string): T[] {
  const filePath = resolveDataFile(filename);
  if (!filePath) return [];
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

let cachedSurnames: IndexedIndiaSurname[] | null = null;
let cachedCasts: IndexedIndiaCast[] | null = null;

function getSurnamesCatalog(): IndexedIndiaSurname[] {
  if (!cachedSurnames) {
    cachedSurnames = loadJsonArray<IndexedIndiaSurname>('india_surnames_index.json');
  }
  return cachedSurnames;
}

function getCastsCatalog(): IndexedIndiaCast[] {
  if (!cachedCasts) {
    cachedCasts = loadJsonArray<IndexedIndiaCast>('india_casts_index.json');
  }
  return cachedCasts;
}

export function resetIndiaCatalogCacheForTest() {
  cachedSurnames = null;
  cachedCasts = null;
}

export function registerIndiaHeritageRoutes(app: FastifyInstance) {
  app.get('/v1/india/surnames', async (request, reply) => {
    const { q, filter, page, limit } = QuerySchema.parse(request.query);
    const catalog = getSurnamesCatalog();
    const query = q.trim().toLowerCase();
    const regionFilter = filter.trim().toLowerCase();

    const filtered = catalog.filter((entry) => {
      if (regionFilter && regionFilter !== 'all') {
        const matchesFilter =
          entry.regionHints.some((r) => r.toLowerCase().includes(regionFilter)) ||
          entry.sources.some((s) => s.toLowerCase().includes(regionFilter));
        if (!matchesFilter) return false;
      }
      if (!query) return true;
      return (
        entry.surname.toLowerCase().includes(query) ||
        entry.summary.toLowerCase().includes(query) ||
        entry.regionHints.some((r) => r.toLowerCase().includes(query))
      );
    });

    if (query) {
      filtered.sort((a, b) => {
        const aExact = a.surname.toLowerCase() === query ? 0 : a.surname.toLowerCase().startsWith(query) ? 1 : 2;
        const bExact = b.surname.toLowerCase() === query ? 0 : b.surname.toLowerCase().startsWith(query) ? 1 : 2;
        if (aExact !== bExact) return aExact - bExact;
        const aHasSum = a.summary ? 0 : 1;
        const bHasSum = b.summary ? 0 : 1;
        if (aHasSum !== bHasSum) return aHasSum - bHasSum;
        return a.surname.localeCompare(b.surname);
      });
    } else {
      filtered.sort((a, b) => {
        const aHasSum = a.summary ? 0 : 1;
        const bHasSum = b.summary ? 0 : 1;
        if (aHasSum !== bHasSum) return aHasSum - bHasSum;
        return a.surname.localeCompare(b.surname);
      });
    }

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * limit;
    const items = filtered.slice(start, start + limit);

    return reply.send({
      totalCatalog: catalog.length,
      total,
      page: safePage,
      limit,
      totalPages,
      items,
    });
  });

  app.get('/v1/india/casts', async (request, reply) => {
    const { q, filter, page, limit } = QuerySchema.parse(request.query);
    const catalog = getCastsCatalog();
    const query = q.trim().toLowerCase();
    const groupFilter = filter.trim().toLowerCase();

    const filtered = catalog.filter((entry) => {
      if (groupFilter && groupFilter !== 'all') {
        const matchesFilter =
          entry.groupTypes.some((g) => g.toLowerCase().includes(groupFilter)) ||
          entry.regionHints.some((r) => r.toLowerCase().includes(groupFilter));
        if (!matchesFilter) return false;
      }
      if (!query) return true;
      return (
        entry.name.toLowerCase().includes(query) ||
        entry.summary.toLowerCase().includes(query) ||
        entry.regionHints.some((r) => r.toLowerCase().includes(query)) ||
        entry.groupTypes.some((g) => g.toLowerCase().includes(query))
      );
    });

    if (query) {
      filtered.sort((a, b) => {
        const aExact = a.name.toLowerCase() === query ? 0 : a.name.toLowerCase().startsWith(query) ? 1 : 2;
        const bExact = b.name.toLowerCase() === query ? 0 : b.name.toLowerCase().startsWith(query) ? 1 : 2;
        if (aExact !== bExact) return aExact - bExact;
        return a.name.localeCompare(b.name);
      });
    }

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * limit;
    const items = filtered.slice(start, start + limit);

    return reply.send({
      totalCatalog: catalog.length,
      total,
      page: safePage,
      limit,
      totalPages,
      items,
    });
  });
}
