import { describe, expect, it } from 'vitest';
import { RESOURCES } from '../miniprogram/mock/resources';
import {
  buildFacets,
  matchesSelection,
  streetSections,
  totalFor,
} from '../miniprogram/services/facets-api';
import { queryResources } from '../miniprogram/services/resource-api';
import { createEmptySelection } from '../miniprogram/stores/resource-filter';

function optionOf(payload: ReturnType<typeof buildFacets>, groupKey: string, value: string) {
  const group = payload.groups.filter(function (item) { return item.key === groupKey; })[0];
  return group.options.filter(function (item) { return item.value === value; })[0];
}

describe('facets payload: counts, zero-count greying and the total', function () {
  it('exposes the four groups with the documented order and modes', function () {
    const payload = buildFacets(createEmptySelection(), RESOURCES);
    expect(payload.groups.map(function (group) { return group.key; })).toEqual([
      'resourceType', 'category', 'industry', 'street',
    ]);
    expect(payload.groups.map(function (group) { return group.mode; })).toEqual([
      'single', 'multi', 'multi', 'multi',
    ]);
    expect(payload.total).toBe(42);
    expect(payload.total).toBe(RESOURCES.length);
  });

  it('greys out options whose count is zero in the default state', function () {
    const payload = buildFacets(createEmptySelection(), RESOURCES);
    const studio = optionOf(payload, 'resourceType', 'live_studio');
    expect(studio.count).toBe(0);
    expect(studio.disabled).toBe(true);

    const biomedicine = optionOf(payload, 'industry', 'biomedicine');
    expect(biomedicine.count).toBe(0);
    expect(biomedicine.disabled).toBe(true);

    const finance = optionOf(payload, 'category', 'finance_service');
    expect(finance.count).toBe(0);
    expect(finance.disabled).toBe(true);

    const xingang = optionOf(payload, 'street', 'xingang_street');
    expect(xingang.count).toBe(0);
    expect(xingang.disabled).toBe(true);

    expect(optionOf(payload, 'resourceType', 'meeting_room').disabled).toBe(false);
  });

  it('counts each group against the other groups, not against itself', function () {
    const selection = createEmptySelection();
    selection.resourceType = 'meeting_room';
    const payload = buildFacets(selection, RESOURCES);
    expect(optionOf(payload, 'resourceType', 'meeting_room').count).toBe(18);
    expect(optionOf(payload, 'resourceType', 'roadshow_hall').count).toBe(12);
    expect(optionOf(payload, 'category', 'event_planning').count).toBe(0);
    expect(optionOf(payload, 'category', 'space_rental').count).toBe(18);
    expect(payload.total).toBe(18);
  });

  it('keeps the total in the payload identical to the list query result', function () {
    const selection = createEmptySelection();
    selection.industry = ['digital_economy'];
    selection.category = ['space_rental'];
    const payload = buildFacets(selection, RESOURCES);
    const list = queryResources(selection, RESOURCES);
    expect(payload.total).toBe(list.total);
    expect(payload.total).toBe(totalFor(selection, RESOURCES));
    expect(list.total).toBe(4);
    expect(matchesSelection(RESOURCES[0], selection)).toBe(true);
  });

  it('groups the eleven streets into three district sections', function () {
    const payload = buildFacets(createEmptySelection(), RESOURCES);
    const sections = streetSections(payload.groups);
    expect(sections.map(function (section) { return section.district; })).toEqual(['yunxi', 'lingang', 'beishan']);
    expect(sections[0].options.length).toBe(4);
    expect(sections[1].options.length).toBe(4);
    expect(sections[2].options.length).toBe(3);
    const allStreets = sections.reduce(function (total, section) { return total + section.options.length; }, 0);
    expect(allStreets).toBe(11);
    expect(sections[2].options.map(function (option) { return option.value; })).toContain('xingang_street');
  });
});
