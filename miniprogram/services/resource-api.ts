import type { FilterSelection } from '../types/filter';
import type { ResourceRow } from '../mock/resources';
import { RESOURCES } from '../mock/resources';
import { matchesSelection } from './facets-api';

export interface ResourceQueryResult {
  items: ResourceRow[];
  total: number;
}

export interface ResourceListTransport {
  query(selection: FilterSelection): Promise<ResourceQueryResult>;
}

export function queryResources(selection: FilterSelection, rows: ResourceRow[]): ResourceQueryResult {
  const matched = rows.filter(function (row) { return matchesSelection(row, selection); });
  return { items: matched, total: matched.length };
}

export function createMockListTransport(delayMs: number): ResourceListTransport {
  return {
    query: function (selection: FilterSelection): Promise<ResourceQueryResult> {
      return new Promise(function (resolve) {
        setTimeout(function () { resolve(queryResources(selection, RESOURCES)); }, delayMs);
      });
    },
  };
}

export const mockListTransport: ResourceListTransport = createMockListTransport(80);
