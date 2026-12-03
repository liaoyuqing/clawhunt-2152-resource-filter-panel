import { describe, expect, it } from 'vitest';
import { RESOURCES } from '../miniprogram/mock/resources';
import { buildFacets } from '../miniprogram/services/facets-api';
import {
  buildSharePath,
  createResourceFilterStore,
  createEmptySelection,
  fromPageParams,
  parseFilter,
  FILTER_GROUPS,
  sanitizeSelection,
  selectionEquals,
  unescapeValue,
  serializeFilter,
  toPageParams,
  type FilterSelection,
} from '../miniprogram/stores/resource-filter';

const sample: FilterSelection = {
  resourceType: 'meeting_room',
  category: ['space_rental', 'event_planning'],
  industry: ['digital_economy', 'smart_manufacturing'],
  street: ['yunxi_street', 'wangjiang_street'],
};

describe('AC3 filter state serialises into page parameters and restores fully', function () {
  it('round-trips every group through serialize and parse', function () {
    const serialized = serializeFilter(sample);
    expect(serialized).toBe('rt.meeting_room;cat.space_rental|event_planning;ind.digital_economy|smart_manufacturing;st.yunxi_street|wangjiang_street');
    const restored = parseFilter(serialized);
    expect(restored).toEqual(sample);
    expect(JSON.stringify(restored)).toBe(JSON.stringify(sample));
    expect(selectionEquals(restored, sample)).toBe(true);
  });

  it('keeps values that contain the separators intact through escape and unescape', function () {
    const tricky: FilterSelection = {
      resourceType: 'meeting|room',
      category: ['brand|service', 'a;b', 'c\\d'],
      industry: [],
      street: [],
    };
    const serialized = serializeFilter(tricky);
    expect(serialized).toBe('rt.meeting\\|room;cat.brand\\|service|a\\;b|c\\\\d');
    expect(parseFilter(serialized)).toEqual(tricky);
    expect(fromPageParams(toPageParams(tricky))).toEqual(tricky);
    expect(parseFilter('cat.a\\|b;ind.c\\;d')).toEqual({
      resourceType: '',
      category: ['a|b'],
      industry: ['c;d'],
      street: [],
    });
  });

  it('round-trips through page parameters, including an encoded value', function () {
    const params = toPageParams(sample);
    expect(Object.keys(params)).toEqual(['f']);
    const restored = fromPageParams(params);
    expect(restored).toEqual(sample);

    const encoded = fromPageParams({ f: encodeURIComponent(serializeFilter(sample)) });
    expect(encoded).toEqual(sample);
  });

  it('builds a share path that restores the same state', function () {
    const sharePath = buildSharePath('pages/resource-list/index', sample);
    expect(sharePath.indexOf('pages/resource-list/index?f=')).toBe(0);
    const query = sharePath.split('?')[1];
    const pair = query.split('&')[0];
    const value = decodeURIComponent(pair.substring(pair.indexOf('=') + 1));
    expect(parseFilter(value)).toEqual(sample);
  });

  it('serialises an empty selection to an empty value and back', function () {
    const empty = createEmptySelection();
    expect(serializeFilter(empty)).toBe('');
    expect(parseFilter('')).toEqual(empty);
    expect(fromPageParams({})).toEqual(empty);
  });

  it('drops unknown share-link values and enforces the industry and street caps', function () {
    const groups = buildFacets(createEmptySelection(), RESOURCES).groups;
    const dirty = parseFilter(
      'rt.live_studio;cat.space_rental|unknown_cat;ind.digital_economy|smart_manufacturing|modern_finance|cultural_creative|green_energy|biomedicine;st.yunxi_street|wangjiang_street|qingshan_street|jinping_street|lingang_street|haizhou_street|wutong_street|donghu_street|beishan_street|nanhu_street|xingang_street'
    );
    const clean = sanitizeSelection(dirty, groups);
    expect(clean.resourceType).toBe('live_studio');
    expect(clean.category).toEqual(['space_rental']);
    expect(clean.industry.length).toBe(5);
    expect(clean.industry.indexOf('biomedicine')).toBe(-1);
    expect(clean.street.length).toBe(10);
    expect(clean.street.indexOf('xingang_street')).toBe(-1);
    expect(JSON.stringify(sanitizeSelection(clean, groups))).toBe(JSON.stringify(clean));
  });
it('ignores an unknown group prefix instead of throwing or polluting the selection', function () {
    expect(function () { parseFilter('zz.a;qq.b;zz.;cat.space_rental'); }).not.toThrow();
    expect(parseFilter('zz.a;qq.b;zz.')).toEqual(createEmptySelection());
    expect(parseFilter('rt.meeting_room;zz.x;ind.digital_economy')).toEqual({
      resourceType: 'meeting_room',
      category: [],
      industry: ['digital_economy'],
      street: [],
    });
    expect(parseFilter('st.' + 'x'.repeat(80))).toEqual(createEmptySelection());
    expect(parseFilter('ind.a|b|c|d|e|f').industry.length).toBe(5);
  });

  it('drops values outside the facets whitelist and keeps the legal ones', function () {
    const groups = buildFacets(createEmptySelection(), RESOURCES).groups;
    const dirty = parseFilter(
      'rt.not_a_type;cat.space_rental|ghost_category;ind.digital_economy|not_an_industry;st.yunxi_street|ghost_street'
    );
    const clean = sanitizeSelection(dirty, groups);
    expect(clean.resourceType).toBe('');
    expect(clean.category).toEqual(['space_rental']);
    expect(clean.industry).toEqual(['digital_economy']);
    expect(clean.street).toEqual(['yunxi_street']);
    expect(FILTER_GROUPS).toEqual(['resourceType', 'category', 'industry', 'street']);
    expect(Object.keys(clean).sort()).toEqual(FILTER_GROUPS.slice().sort());
  });

  it('store.restore discards tampered page parameters before the first list load', function () {
    const store = createResourceFilterStore();
    let changes = 0;
    store.onChange(function () { changes += 1; });
    const payload = buildFacets(createEmptySelection(), RESOURCES);
    const tampered = parseFilter('rt.live_studio;cat.brand_service|ghost;ind.digital_economy;st.ghost_street');
    const safe = store.restore(tampered, payload);
    expect(safe).toEqual({
      resourceType: 'live_studio',
      category: ['brand_service'],
      industry: ['digital_economy'],
      street: [],
    });
    expect(store.selection).toEqual(safe);
    expect(store.total).toBe(42);
    expect(changes).toBe(1);
    expect(store.refreshes).toBe(0);
  });

  it('escapes a dot inside a value so the prefix dot stays the only separator', function () {
    const dotted: FilterSelection = {
      resourceType: 'a.b',
      category: ['x.y', 'plain'],
      industry: [],
      street: [],
    };
    const serialized = serializeFilter(dotted);
    expect(serialized).toBe('rt.a\\.b;cat.x\\.y|plain');
    expect(parseFilter(serialized)).toEqual(dotted);
    expect(parseFilter('rt.a\\.b')).toEqual({
      resourceType: 'a.b',
      category: [],
      industry: [],
      street: [],
    });
  });

  it('treats a trailing lone backslash as a literal backslash', function () {
    expect(unescapeValue('a\\')).toBe('a\\');
    expect(parseFilter('rt.a\\')).toEqual({
      resourceType: 'a\\',
      category: [],
      industry: [],
      street: [],
    });
    const tailed: FilterSelection = {
      resourceType: 'ends\\',
      category: ['x\\'],
      industry: [],
      street: [],
    };
    expect(parseFilter(serializeFilter(tailed))).toEqual(tailed);
  });
});