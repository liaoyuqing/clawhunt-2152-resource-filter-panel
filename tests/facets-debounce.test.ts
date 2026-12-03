import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RESOURCES } from '../miniprogram/mock/resources';
import { buildFacets, createMockFacetsTransport } from '../miniprogram/services/facets-api';
import { createDebouncedTask } from '../miniprogram/utils/debounce';
import { createEmptySelection, type FilterSelection } from '../miniprogram/stores/resource-filter';

function selectionWithIndustry(): FilterSelection {
  const selection = createEmptySelection();
  selection.industry = ['digital_economy'];
  return selection;
}

describe('facets refetch is debounced by 300 ms', function () {
  beforeEach(function () {
    vi.useFakeTimers();
  });

  afterEach(function () {
    vi.useRealTimers();
  });

  it('does not call the loader before 300 ms and calls it once after', function () {
    const loader = vi.fn();
    const task = createDebouncedTask<FilterSelection>(loader, 300);
    task.schedule(selectionWithIndustry());

    vi.advanceTimersByTime(299);
    expect(loader).toHaveBeenCalledTimes(0);
    expect(task.isPending()).toBe(true);

    vi.advanceTimersByTime(1);
    expect(loader).toHaveBeenCalledTimes(1);
    expect(loader.mock.calls[0][0].industry).toEqual(['digital_economy']);
    expect(task.isPending()).toBe(false);
  });

  it('collapses a burst of changes inside the window into one call with the latest state', function () {
    const loader = vi.fn();
    const task = createDebouncedTask<FilterSelection>(loader, 300);
    const first = createEmptySelection();
    first.category = ['space_rental'];
    const second = createEmptySelection();
    second.category = ['space_rental', 'brand_service'];
    const third = createEmptySelection();
    third.category = ['brand_service'];

    task.schedule(first);
    vi.advanceTimersByTime(120);
    task.schedule(second);
    vi.advanceTimersByTime(120);
    task.schedule(third);
    vi.advanceTimersByTime(299);
    expect(loader).toHaveBeenCalledTimes(0);

    vi.advanceTimersByTime(1);
    expect(loader).toHaveBeenCalledTimes(1);
    expect(loader.mock.calls[0][0].category).toEqual(['brand_service']);
  });

  it('restarts the window on every change and can be flushed or cancelled', function () {
    const loader = vi.fn();
    const task = createDebouncedTask<FilterSelection>(loader, 300);
    task.schedule(selectionWithIndustry());
    vi.advanceTimersByTime(200);
    task.schedule(createEmptySelection());
    vi.advanceTimersByTime(200);
    expect(loader).toHaveBeenCalledTimes(0);

    task.flush();
    expect(loader).toHaveBeenCalledTimes(1);
    expect(loader.mock.calls[0][0].industry).toEqual([]);
    vi.advanceTimersByTime(300);
    expect(loader).toHaveBeenCalledTimes(1);

    task.schedule(selectionWithIndustry());
    task.cancel();
    vi.advanceTimersByTime(500);
    expect(loader).toHaveBeenCalledTimes(1);
  });

  it('updates the counts of the other groups from the refetched payload', function () {
    const empty = buildFacets(createEmptySelection(), RESOURCES);
    const filtered = buildFacets(selectionWithIndustry(), RESOURCES);
    const typeCount = function (payload: typeof empty, value: string): number {
      const group = payload.groups.filter(function (item) { return item.key === 'resourceType'; })[0];
      return group.options.filter(function (item) { return item.value === value; })[0].count;
    };
    expect(typeCount(empty, 'meeting_room')).toBe(18);
    expect(typeCount(filtered, 'meeting_room')).toBe(4);
    expect(typeCount(empty, 'roadshow_hall')).toBe(12);
    expect(typeCount(filtered, 'roadshow_hall')).toBe(4);
  });

  it('resolves the mock transport to a payload whose total equals the facet button count', async function () {
    vi.useRealTimers();
    const transport = createMockFacetsTransport(5);
    const payload = await transport.request(selectionWithIndustry());
    expect(payload.total).toBe(15);
    const groups = payload.groups.filter(function (item) { return item.key === 'industry'; });
    expect(groups.length).toBe(1);
    expect(payload.groups.length).toBe(4);
  });
});
