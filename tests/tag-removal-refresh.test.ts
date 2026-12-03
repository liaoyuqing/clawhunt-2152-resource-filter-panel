import { describe, expect, it } from 'vitest';
import { RESOURCES } from '../miniprogram/mock/resources';
import { buildFacets } from '../miniprogram/services/facets-api';
import { queryResources } from '../miniprogram/services/resource-api';
import {
  ResourceFilterStore,
  createEmptySelection,
  type RefreshReason,
} from '../miniprogram/stores/resource-filter';

function storeWithChips(): { store: ResourceFilterStore; calls: RefreshReason[] } {
  const store = new ResourceFilterStore();
  store.setFacets(buildFacets(createEmptySelection(), RESOURCES));
  store.applySelection({
    resourceType: '',
    category: ['space_rental', 'brand_service'],
    industry: ['digital_economy'],
    street: [],
  });
  const calls: RefreshReason[] = [];
  store.onRefresh(function (reason) {
    calls.push(reason);
  });
  return { store: store, calls: calls };
}

describe('AC2 remove one chip from the selected-condition bar', function () {
  it('deletes the matching condition from the store', function () {
    const { store } = storeWithChips();
    const before = store.snapshot();
    expect(before.chips.length).toBe(3);
    expect(before.chips.map(function (chip) { return chip.key; })).toEqual([
      'category:space_rental',
      'category:brand_service',
      'industry:digital_economy',
    ]);

    const removed = store.removeCondition('category', 'space_rental');
    expect(removed).toBe(true);
    expect(store.selection.category).toEqual(['brand_service']);
    expect(store.selection.category.indexOf('space_rental')).toBe(-1);
    expect(store.snapshot().chips.map(function (chip) { return chip.key; })).toEqual([
      'category:brand_service',
      'industry:digital_economy',
    ]);
  });

  it('triggers exactly one list refresh, synchronously, with reason remove-tag', function () {
    const { store, calls } = storeWithChips();
    const before = queryResources(store.selection, RESOURCES).total;
    expect(before).toBe(7);

    store.removeCondition('category', 'space_rental');
    expect(calls.length).toBe(1);
    expect(calls[0]).toBe('remove-tag');
    expect(store.refreshes).toBe(1);

    const after = queryResources(store.selection, RESOURCES).total;
    expect(after).toBe(3);
    expect(after).toBeLessThan(before);

    store.removeCondition('category', 'space_rental');
    expect(calls.length).toBe(1);
  });

  it('keeps the remaining chips removable and refreshes once each time', function () {
    const { store, calls } = storeWithChips();
    store.removeCondition('category', 'space_rental');
    store.removeCondition('industry', 'digital_economy');
    expect(calls.length).toBe(2);
    expect(calls).toEqual(['remove-tag', 'remove-tag']);
    expect(store.snapshot().chips.length).toBe(1);

    store.removeCondition('category', 'brand_service');
    expect(calls.length).toBe(3);
    expect(store.countSelected()).toBe(0);
    expect(store.snapshot().chips.length).toBe(0);
  });

  it('does not refresh when the chip is not selected', function () {
    const { store, calls } = storeWithChips();
    expect(store.removeCondition('category', 'policy_service')).toBe(false);
    expect(calls.length).toBe(0);
  });
  it('removes one bar chip and refreshes the list exactly once', function () {
    const store = new ResourceFilterStore();
    store.setFacets(buildFacets(createEmptySelection(), RESOURCES));
    store.applySelection({
      resourceType: '',
      category: ['space_rental', 'brand_service'],
      industry: ['digital_economy'],
      street: [],
    });
    const calls: RefreshReason[] = [];
    store.onRefresh(function (reason) {
      calls.push(reason);
    });
    const before = queryResources(store.selection, RESOURCES).total;
    store.removeCondition('category', 'space_rental');
    expect(store.selection.category).toEqual(['brand_service']);
    expect(calls).toEqual(['remove-tag']);
    expect(store.refreshes).toBe(1);
    expect(before).toBe(7);
    expect(queryResources(store.selection, RESOURCES).total).toBe(3);
  });
});
