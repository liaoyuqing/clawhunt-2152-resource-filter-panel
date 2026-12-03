import type { FacetGroup, FacetsPayload, FilterChip, FilterGroupKey, FilterSelection } from '../types/filter';

export type { FacetGroup, FilterChip, FilterGroupKey, FilterSelection } from '../types/filter';

export const INDUSTRY_LIMIT = 5;
export const STREET_LIMIT = 10;
export const FACETS_DEBOUNCE_MS = 300;

const GROUP_PREFIX: Record<FilterGroupKey, string> = {
  resourceType: 'rt',
  category: 'cat',
  industry: 'ind',
  street: 'st',
};

const PREFIX_GROUP: Record<string, FilterGroupKey> = {
  rt: 'resourceType',
  cat: 'category',
  ind: 'industry',
  st: 'street',
};

export const FILTER_GROUPS: FilterGroupKey[] = ['resourceType', 'category', 'industry', 'street'];

const GROUP_TITLE: Record<FilterGroupKey, string> = {
  resourceType: '资源类型',
  category: '资源分类',
  industry: '行业标签',
  street: '所在街道',
};

export function createEmptySelection(): FilterSelection {
  return { resourceType: '', category: [], industry: [], street: [] };
}

export function cloneSelection(selection: FilterSelection): FilterSelection {
  return {
    resourceType: selection.resourceType,
    category: selection.category.slice(),
    industry: selection.industry.slice(),
    street: selection.street.slice(),
  };
}

export function valuesOf(selection: FilterSelection, group: FilterGroupKey): string[] {
  if (group === 'resourceType') return selection.resourceType ? [selection.resourceType] : [];
  if (group === 'category') return selection.category;
  if (group === 'industry') return selection.industry;
  return selection.street;
}

export function limitOf(group: FilterGroupKey): number {
  if (group === 'industry') return INDUSTRY_LIMIT;
  if (group === 'street') return STREET_LIMIT;
  return 0;
}

export const GROUP_SEP = ';';
export const VALUE_SEP = '|';
export const ESCAPE_CHAR = '\\';
export const MAX_VALUE_LENGTH = 64;

function escapeValue(value: string): string {
  let out = '';
  for (let i = 0; i < value.length; i += 1) {
    const ch = value.charAt(i);
    if (ch === ESCAPE_CHAR || ch === VALUE_SEP || ch === GROUP_SEP || ch === '.') out += ESCAPE_CHAR + ch;
    else out += ch;
  }
  return out;
}

export function unescapeValue(raw: string): string {
  // A trailing lone backslash stays a literal backslash, never dropped.
  let out = '';
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw.charAt(i);
    if (ch === ESCAPE_CHAR && i + 1 < raw.length) {
      out += raw.charAt(i + 1);
      i += 1;
      continue;
    }
    out += ch;
  }
  return out;
}

function splitEscaped(raw: string, sep: string): string[] {
  // Same trailing-backslash rule: a lone final backslash is carried verbatim.
  const parts: string[] = [];
  let current = '';
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw.charAt(i);
    if (ch === ESCAPE_CHAR && i + 1 < raw.length) {
      current += ch + raw.charAt(i + 1);
      i += 1;
      continue;
    }
    if (ch === sep) {
      parts.push(current);
      current = '';
      continue;
    }
    current += ch;
  }
  parts.push(current);
  return parts;
}

function indexOfStructureDot(head: string): number {
  for (let i = 0; i < head.length; i += 1) {
    if (head.charAt(i) === ESCAPE_CHAR) {
      i += 1;
      continue;
    }
    if (head.charAt(i) === '.') return i;
  }
  return -1;
}

function encodeValues(prefix: string, values: string[]): string {
  return prefix + '.' + values.map(escapeValue).join(VALUE_SEP);
}

export function serializeFilter(selection: FilterSelection): string {
  const parts: string[] = [];
  if (selection.resourceType) parts.push(encodeValues(GROUP_PREFIX.resourceType, [selection.resourceType]));
  if (selection.category.length > 0) parts.push(encodeValues(GROUP_PREFIX.category, selection.category));
  if (selection.industry.length > 0) parts.push(encodeValues(GROUP_PREFIX.industry, selection.industry));
  if (selection.street.length > 0) parts.push(encodeValues(GROUP_PREFIX.street, selection.street));
  return parts.join(GROUP_SEP);
}

export function parseFilter(raw: string): FilterSelection {
  const out = createEmptySelection();
  if (!raw) return out;
  const segments = splitEscaped(raw, GROUP_SEP);
  for (let i = 0; i < segments.length; i += 1) {
    const tokens = splitEscaped(segments[i], VALUE_SEP);
    const head = tokens[0];
    const dot = indexOfStructureDot(head);
    const prefix = dot >= 0 ? head.substring(0, dot) : head;
    const group = PREFIX_GROUP[prefix];
    if (!group || FILTER_GROUPS.indexOf(group) < 0) continue;
    const rawValues: string[] = [];
    if (dot >= 0) rawValues.push(head.substring(dot + 1));
    for (let j = 1; j < tokens.length; j += 1) rawValues.push(tokens[j]);
    let values = rawValues
      .map(unescapeValue)
      .filter(function (token) { return token.length > 0 && token.length <= MAX_VALUE_LENGTH; });
    const cap = group === 'industry' || group === 'street' ? limitOf(group) : 0;
    if (cap > 0 && values.length > cap) values = values.slice(0, cap);
    if (group === 'resourceType') {
      out.resourceType = values[0] || '';
    } else if (group === 'category') {
      out.category = values;
    } else if (group === 'industry') {
      out.industry = values;
    } else {
      out.street = values;
    }
  }
  return out;
}

export function toPageParams(selection: FilterSelection): Record<string, string> {
  return { f: serializeFilter(selection) };
}

export function fromPageParams(params: Record<string, string | undefined>): FilterSelection {
  const raw = params && params.f ? params.f : '';
  if (!raw) return createEmptySelection();
  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch (err) {
    decoded = raw;
  }
  return parseFilter(decoded);
}

export function buildSharePath(basePath: string, selection: FilterSelection): string {
  const serialized = serializeFilter(selection);
  return serialized ? basePath + '?f=' + encodeURIComponent(serialized) : basePath;
}

export function selectionEquals(a: FilterSelection, b: FilterSelection): boolean {
  return serializeFilter(a) === serializeFilter(b);
}

export function sanitizeSelection(selection: FilterSelection, groups: FacetGroup[]): FilterSelection {
  const out = createEmptySelection();
  const known: Record<string, string[]> = {};
  for (let i = 0; i < groups.length; i += 1) {
    const key = groups[i].key;
    if (FILTER_GROUPS.indexOf(key) < 0) continue;
    known[key] = groups[i].options.map(function (option) { return option.value; });
  }
  if (selection.resourceType && (known.resourceType || []).indexOf(selection.resourceType) >= 0) {
    out.resourceType = selection.resourceType;
  }
  function keep(group: FilterGroupKey, values: string[], limit: number): string[] {
    const allowed = known[group] || [];
    const unique: string[] = [];
    for (let i = 0; i < values.length && unique.length < limit; i += 1) {
      if (allowed.indexOf(values[i]) >= 0 && unique.indexOf(values[i]) < 0) unique.push(values[i]);
    }
    return unique;
  }
  out.category = keep('category', selection.category, 99);
  out.industry = keep('industry', selection.industry, INDUSTRY_LIMIT);
  out.street = keep('street', selection.street, STREET_LIMIT);
  return out;
}

export function describeSelection(groups: FacetGroup[], selection: FilterSelection): FilterChip[] {
  const chips: FilterChip[] = [];
  for (let i = 0; i < groups.length; i += 1) {
    const group = groups[i];
    const values = valuesOf(selection, group.key);
    for (let j = 0; j < values.length; j += 1) {
      const value = values[j];
      let label = value;
      for (let k = 0; k < group.options.length; k += 1) {
        if (group.options[k].value === value) label = group.options[k].label;
      }
      chips.push({
        key: group.key + ':' + value,
        group: group.key,
        groupTitle: group.title || GROUP_TITLE[group.key],
        value: value,
        label: label,
      });
    }
  }
  return chips;
}

export type RefreshReason = 'remove-tag' | 'confirm' | 'reset';

export interface ToggleResult {
  changed: boolean;
  blocked: '' | 'disabled' | 'limit';
}

export interface StoreSnapshot {
  selection: FilterSelection;
  chips: FilterChip[];
  total: number;
  selectedCount: number;
}

export class ResourceFilterStore {
  private state: FilterSelection;
  private groups: FacetGroup[] = [];
  private totalCount = 0;
  private refreshHandlers: Array<(reason: RefreshReason, selection: FilterSelection) => void> = [];
  private changeHandlers: Array<(snapshot: StoreSnapshot) => void> = [];
  private refreshCalls = 0;

  constructor(initial?: FilterSelection) {
    this.state = initial ? cloneSelection(initial) : createEmptySelection();
  }

  get selection(): FilterSelection {
    return cloneSelection(this.state);
  }

  get facets(): FacetGroup[] {
    return this.groups;
  }

  get total(): number {
    return this.totalCount;
  }

  get refreshes(): number {
    return this.refreshCalls;
  }

  snapshot(): StoreSnapshot {
    return {
      selection: cloneSelection(this.state),
      chips: describeSelection(this.groups, this.state),
      total: this.totalCount,
      selectedCount: this.countSelected(),
    };
  }

  onChange(handler: (snapshot: StoreSnapshot) => void): () => void {
    this.changeHandlers.push(handler);
    return () => {
      this.changeHandlers = this.changeHandlers.filter(function (item) { return item !== handler; });
    };
  }

  onRefresh(handler: (reason: RefreshReason, selection: FilterSelection) => void): () => void {
    this.refreshHandlers.push(handler);
    return () => {
      this.refreshHandlers = this.refreshHandlers.filter(function (item) { return item !== handler; });
    };
  }

  countSelected(): number {
    return (this.state.resourceType ? 1 : 0) + this.state.category.length + this.state.industry.length + this.state.street.length;
  }

  setFacets(payload: FacetsPayload): void {
    this.groups = payload.groups;
    this.totalCount = payload.total;
    this.emitChange();
  }

  hydrate(selection: FilterSelection): void {
    const next = this.groups.length > 0 ? sanitizeSelection(selection, this.groups) : selection;
    this.state = cloneSelection(next);
    this.emitChange();
  }

  // Applies a restored selection only after the facets whitelist has arrived, so a
  // tampered page parameter can never reach the list request or the shared state.
  restore(selection: FilterSelection, payload: FacetsPayload): FilterSelection {
    const safe = sanitizeSelection(selection, payload.groups);
    this.groups = payload.groups;
    this.totalCount = payload.total;
    this.state = safe;
    this.emitChange();
    return cloneSelection(safe);
  }

  toggle(group: FilterGroupKey, value: string): ToggleResult {
    const groupDef = this.groups.filter(function (item) { return item.key === group; })[0];
    const selected = valuesOf(this.state, group);
    const already = selected.indexOf(value) >= 0;
    const limit = groupDef && groupDef.limit > 0 ? groupDef.limit : limitOf(group);
    if (!already && group !== 'resourceType' && limit > 0 && selected.length >= limit) {
      return { changed: false, blocked: 'limit' };
    }
    if (groupDef) {
      const option = groupDef.options.filter(function (item) { return item.value === value; })[0];
      if (!option) return { changed: false, blocked: 'disabled' };
      if (option.disabled && !already) return { changed: false, blocked: 'disabled' };
    }
    if (group === 'resourceType') {
      this.state.resourceType = already ? '' : value;
      this.emitChange();
      return { changed: true, blocked: '' };
    }
    if (already) {
      if (group === 'category') this.state.category = selected.filter(function (item) { return item !== value; });
      if (group === 'industry') this.state.industry = selected.filter(function (item) { return item !== value; });
      if (group === 'street') this.state.street = selected.filter(function (item) { return item !== value; });
      this.emitChange();
      return { changed: true, blocked: '' };
    }
    if (group === 'category') this.state.category = selected.concat([value]);
    if (group === 'industry') this.state.industry = selected.concat([value]);
    if (group === 'street') this.state.street = selected.concat([value]);
    this.emitChange();
    return { changed: true, blocked: '' };
  }

  removeCondition(group: FilterGroupKey, value: string): boolean {
    const selected = valuesOf(this.state, group);
    if (selected.indexOf(value) < 0) return false;
    if (group === 'resourceType') {
      this.state.resourceType = '';
    } else if (group === 'category') {
      this.state.category = selected.filter(function (item) { return item !== value; });
    } else if (group === 'industry') {
      this.state.industry = selected.filter(function (item) { return item !== value; });
    } else {
      this.state.street = selected.filter(function (item) { return item !== value; });
    }
    this.emitChange();
    this.emitRefresh('remove-tag');
    return true;
  }

  applySelection(selection: FilterSelection): boolean {
    const next = cloneSelection(selection);
    next.industry = next.industry.slice(0, INDUSTRY_LIMIT);
    next.street = next.street.slice(0, STREET_LIMIT);
    const changed = !selectionEquals(this.state, next);
    this.state = next;
    this.emitChange();
    return changed;
  }

  confirm(selection: FilterSelection, payload?: FacetsPayload): void {
    this.applySelection(selection);
    if (payload) {
      this.groups = payload.groups;
      this.totalCount = payload.total;
    }
    this.emitChange();
    this.emitRefresh('confirm');
  }

  reset(): void {
    this.state = createEmptySelection();
    this.emitChange();
    this.emitRefresh('reset');
  }

  private emitChange(): void {
    const snapshot = this.snapshot();
    for (let i = 0; i < this.changeHandlers.length; i += 1) this.changeHandlers[i](snapshot);
  }

  private emitRefresh(reason: RefreshReason): void {
    this.refreshCalls += 1;
    const selection = cloneSelection(this.state);
    for (let i = 0; i < this.refreshHandlers.length; i += 1) this.refreshHandlers[i](reason, selection);
  }
}

export function createResourceFilterStore(initial?: FilterSelection): ResourceFilterStore {
  return new ResourceFilterStore(initial);
}

// Shared by the list view and the map view of the mini program.
export const filterStore = new ResourceFilterStore();