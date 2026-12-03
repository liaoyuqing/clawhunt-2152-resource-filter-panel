import { describe, expect, it } from 'vitest';
import { RESOURCES } from '../miniprogram/mock/resources';
import { buildFacets } from '../miniprogram/services/facets-api';
import {
  buildSharePath,
  createEmptySelection,
  fromPageParams,
  parseFilter,
  sanitizeSelection,
  selectionEquals,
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
});
