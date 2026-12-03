import type { FacetGroup, FacetsPayload, FilterGroupKey, FilterSelection, StreetSection } from '../types/filter';
import type { ResourceRow } from '../mock/resources';
import { RESOURCES } from '../mock/resources';
import { CATEGORIES, DISTRICTS, INDUSTRIES, RESOURCE_TYPES, STREETS } from '../mock/catalog';

export interface FacetsTransport {
  request(selection: FilterSelection): Promise<FacetsPayload>;
}

export function matchesSelection(row: ResourceRow, selection: FilterSelection, skip?: FilterGroupKey): boolean {
  if (skip !== 'resourceType' && selection.resourceType && row.type !== selection.resourceType) return false;
  if (skip !== 'category' && selection.category.length > 0 && selection.category.indexOf(row.category) < 0) return false;
  if (skip !== 'industry' && selection.industry.length > 0 && selection.industry.indexOf(row.industry) < 0) return false;
  if (skip !== 'street' && selection.street.length > 0 && selection.street.indexOf(row.street) < 0) return false;
  return true;
}

export function totalFor(selection: FilterSelection, rows: ResourceRow[]): number {
  return rows.filter(function (row) { return matchesSelection(row, selection); }).length;
}

function countFor(group: FilterGroupKey, value: string, selection: FilterSelection, rows: ResourceRow[]): number {
  return rows.filter(function (row) {
    if (!matchesSelection(row, selection, group)) return false;
    if (group === 'resourceType') return row.type === value;
    if (group === 'category') return row.category === value;
    if (group === 'industry') return row.industry === value;
    return row.street === value;
  }).length;
}

function selectedValues(group: FilterGroupKey, selection: FilterSelection): string[] {
  if (group === 'resourceType') return selection.resourceType ? [selection.resourceType] : [];
  if (group === 'category') return selection.category;
  if (group === 'industry') return selection.industry;
  return selection.street;
}

export function buildFacets(selection: FilterSelection, rows: ResourceRow[]): FacetsPayload {
  const groups: FacetGroup[] = [
    {
      key: 'resourceType',
      title: '资源类型',
      mode: 'single',
      limit: 1,
      options: RESOURCE_TYPES.map(function (item) {
        const count = countFor('resourceType', item.value, selection, rows);
        return {
          value: item.value,
          label: item.label,
          count: count,
          disabled: count === 0 && selectedValues('resourceType', selection).indexOf(item.value) < 0,
        };
      }),
    },
    {
      key: 'category',
      title: '资源分类',
      mode: 'multi',
      limit: CATEGORIES.length,
      options: CATEGORIES.map(function (item) {
        const count = countFor('category', item.value, selection, rows);
        return {
          value: item.value,
          label: item.label,
          count: count,
          disabled: count === 0 && selectedValues('category', selection).indexOf(item.value) < 0,
        };
      }),
    },
    {
      key: 'industry',
      title: '行业标签',
      mode: 'multi',
      limit: 5,
      options: INDUSTRIES.map(function (item) {
        const count = countFor('industry', item.value, selection, rows);
        return {
          value: item.value,
          label: item.label,
          count: count,
          disabled: count === 0 && selectedValues('industry', selection).indexOf(item.value) < 0,
        };
      }),
    },
    {
      key: 'street',
      title: '所在街道',
      mode: 'multi',
      limit: 10,
      options: STREETS.map(function (item) {
        const count = countFor('street', item.value, selection, rows);
        return {
          value: item.value,
          label: item.label,
          count: count,
          disabled: count === 0 && selectedValues('street', selection).indexOf(item.value) < 0,
          district: item.district,
        };
      }),
    },
  ];
  return { groups: groups, total: totalFor(selection, rows), fetchedAt: Date.now() };
}

export function streetSections(groups: FacetGroup[]): StreetSection[] {
  const streetGroup = groups.filter(function (group) { return group.key === 'street'; })[0];
  if (!streetGroup) return [];
  return DISTRICTS.map(function (district) {
    return {
      district: district.value,
      districtLabel: district.label,
      options: streetGroup.options.filter(function (option) { return option.district === district.value; }),
    };
  }).filter(function (section) { return section.options.length > 0; });
}

export function createMockFacetsTransport(delayMs: number): FacetsTransport {
  return {
    request: function (selection: FilterSelection): Promise<FacetsPayload> {
      return new Promise(function (resolve) {
        setTimeout(function () { resolve(buildFacets(selection, RESOURCES)); }, delayMs);
      });
    },
  };
}

export const mockFacetsTransport: FacetsTransport = createMockFacetsTransport(120);

export function requestFacets(selection: FilterSelection, transport?: FacetsTransport): Promise<FacetsPayload> {
  const active = transport || mockFacetsTransport;
  return active.request(selection);
}
