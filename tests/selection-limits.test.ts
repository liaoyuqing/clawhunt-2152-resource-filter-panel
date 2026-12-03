import { describe, expect, it } from 'vitest';
import { RESOURCES } from '../miniprogram/mock/resources';
import { buildFacets } from '../miniprogram/services/facets-api';
import {
  INDUSTRY_LIMIT,
  ResourceFilterStore,
  STREET_LIMIT,
  createEmptySelection,
} from '../miniprogram/stores/resource-filter';

function freshStore(): ResourceFilterStore {
  const store = new ResourceFilterStore();
  store.setFacets(buildFacets(createEmptySelection(), RESOURCES));
  return store;
}

describe('selection caps: industry 5, street 10', function () {
  it('keeps at most five industry tags and rejects the sixth', function () {
    const store = freshStore();
    const industries = ['digital_economy', 'smart_manufacturing', 'modern_finance', 'cultural_creative', 'green_energy'];
    for (let i = 0; i < industries.length; i += 1) {
      const result = store.toggle('industry', industries[i]);
      expect(result.changed).toBe(true);
    }
    expect(store.selection.industry.length).toBe(INDUSTRY_LIMIT);

    const sixth = store.toggle('industry', 'biomedicine');
    expect(sixth.changed).toBe(false);
    expect(sixth.blocked).toBe('limit');
    expect(store.selection.industry.length).toBe(5);
    expect(store.selection.industry.indexOf('biomedicine')).toBe(-1);

    const removed = store.toggle('industry', 'digital_economy');
    expect(removed.changed).toBe(true);
    expect(store.selection.industry.length).toBe(4);
    const again = store.toggle('industry', 'digital_economy');
    expect(again.changed).toBe(true);
    expect(store.selection.industry.length).toBe(5);
    expect(store.selection.industry).toContain(industries[0]);
  });

  it('keeps at most ten streets and rejects the eleventh', function () {
    const store = freshStore();
    const streets = [
      'yunxi_street', 'wangjiang_street', 'qingshan_street', 'jinping_street', 'lingang_street',
      'haizhou_street', 'wutong_street', 'donghu_street', 'beishan_street', 'nanhu_street',
    ];
    for (let i = 0; i < streets.length; i += 1) {
      expect(store.toggle('street', streets[i]).changed).toBe(true);
    }
    expect(store.selection.street.length).toBe(STREET_LIMIT);
    const eleventh = store.toggle('street', 'xingang_street');
    expect(eleventh.changed).toBe(false);
    expect(eleventh.blocked).toBe('limit');
    expect(store.selection.street.length).toBe(10);
  });

  it('behaves as a single select for the resource type group', function () {
    const store = freshStore();
    expect(store.toggle('resourceType', 'meeting_room').changed).toBe(true);
    expect(store.toggle('resourceType', 'roadshow_hall').changed).toBe(true);
    expect(store.selection.resourceType).toBe('roadshow_hall');
    expect(store.toggle('resourceType', 'roadshow_hall').changed).toBe(true);
    expect(store.selection.resourceType).toBe('');
  });

  it('blocks options whose count is zero, but allows a selected zero-count option to be cleared', function () {
    const store = freshStore();
    const blocked = store.toggle('industry', 'biomedicine');
    expect(blocked.changed).toBe(false);
    expect(blocked.blocked).toBe('disabled');
    expect(store.selection.industry).toEqual([]);

    const crafted = createEmptySelection();
    crafted.industry = ['biomedicine'];
    store.applySelection(crafted);
    store.setFacets(buildFacets(crafted, RESOURCES));
    const industryGroup = store.facets.filter(function (group) { return group.key === 'industry'; })[0];
    const option = industryGroup.options.filter(function (item) { return item.value === 'biomedicine'; })[0];
    expect(option.count).toBe(0);
    expect(option.disabled).toBe(false);
    expect(store.toggle('industry', 'biomedicine').changed).toBe(true);
    expect(store.selection.industry).toEqual([]);
  });

  it('trims an over-long restored selection down to the caps', function () {
    const store = freshStore();
    store.applySelection({
      resourceType: '',
      category: [],
      industry: ['digital_economy', 'smart_manufacturing', 'modern_finance', 'cultural_creative', 'green_energy', 'biomedicine'],
      street: [
        'yunxi_street', 'wangjiang_street', 'qingshan_street', 'jinping_street', 'lingang_street',
        'haizhou_street', 'wutong_street', 'donghu_street', 'beishan_street', 'nanhu_street', 'xingang_street',
      ],
    });
    expect(store.selection.industry.length).toBe(5);
    expect(store.selection.street.length).toBe(10);
  });
});
