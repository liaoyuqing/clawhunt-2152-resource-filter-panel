import type { FacetGroup, FilterGroupKey, FilterSelection, StreetSection } from '../../types/filter';
import { requestFacets, streetSections } from '../../services/facets-api';
import {
  FACETS_DEBOUNCE_MS,
  cloneSelection,
  createEmptySelection,
} from '../../stores/resource-filter';
import { createDebouncedTask } from '../../utils/debounce';
import type { DebouncedTask } from '../../utils/debounce';

interface DraftValues {
  resourceType: string[];
  category: string[];
  industry: string[];
  street: string[];
}

interface PanelData {
  draft: FilterSelection;
  draftValues: DraftValues;
  typeGroup: FacetGroup | null;
  categoryGroup: FacetGroup | null;
  industryGroup: FacetGroup | null;
  sections: StreetSection[];
  allGroups: FacetGroup[];
  panelTotal: number;
  selectedCount: number;
  loading: boolean;
  scrollTarget: string;
}

interface PanelCtx {
  data: PanelData;
  properties: {
    visible: boolean;
    selection: FilterSelection;
    facets: FacetGroup[];
    total: number;
    anchor: string;
  };
  setData(patch: Partial<PanelData>): void;
  triggerEvent(name: string, detail: Record<string, unknown>): void;
  __task: DebouncedTask<FilterSelection> | null;
  __seq: number;
}

function emptyDraftValues(): DraftValues {
  return { resourceType: [], category: [], industry: [], street: [] };
}

function toDraftValues(selection: FilterSelection): DraftValues {
  return {
    resourceType: selection.resourceType ? [selection.resourceType] : [],
    category: selection.category.slice(),
    industry: selection.industry.slice(),
    street: selection.street.slice(),
  };
}

function countValues(values: DraftValues): number {
  return values.resourceType.length + values.category.length + values.industry.length + values.street.length;
}

function groupOf(groups: FacetGroup[], key: FilterGroupKey): FacetGroup | null {
  const hit = groups.filter(function (group) { return group.key === key; })[0];
  return hit || null;
}

function ensureTask(ctx: PanelCtx): DebouncedTask<FilterSelection> {
  if (!ctx.__task) {
    ctx.__task = createDebouncedTask<FilterSelection>(function (selection) {
      const seq = (ctx.__seq += 1);
      ctx.setData({ loading: true });
      requestFacets(selection).then(function (payload) {
        if (seq !== ctx.__seq) return;
        ctx.setData({
          typeGroup: groupOf(payload.groups, 'resourceType'),
          categoryGroup: groupOf(payload.groups, 'category'),
          industryGroup: groupOf(payload.groups, 'industry'),
          sections: streetSections(payload.groups),
          allGroups: payload.groups,
          panelTotal: payload.total,
          loading: false,
        });
      });
    }, FACETS_DEBOUNCE_MS);
  }
  return ctx.__task;
}

Component({
  options: { styleIsolation: 'apply-shared' },
  properties: {
    visible: { type: Boolean, value: false },
    selection: { type: Object, value: {} },
    facets: { type: Array, value: [] },
    total: { type: Number, value: 0 },
    anchor: { type: String, value: '' },
  },
  data: {
    draft: createEmptySelection(),
    draftValues: emptyDraftValues(),
    typeGroup: null,
    categoryGroup: null,
    industryGroup: null,
    sections: [],
    allGroups: [],
    panelTotal: 0,
    selectedCount: 0,
    loading: false,
    scrollTarget: '',
  },
  observers: {
    visible: function (this: PanelCtx, visible: boolean) {
      if (!visible) return;
      const selection = cloneSelection((this.properties.selection as FilterSelection) || createEmptySelection());
      const groups = this.properties.facets || [];
      this.setData({
        draft: selection,
        draftValues: toDraftValues(selection),
        typeGroup: groupOf(groups, 'resourceType'),
        categoryGroup: groupOf(groups, 'category'),
        industryGroup: groupOf(groups, 'industry'),
        sections: streetSections(groups),
        allGroups: groups,
        panelTotal: this.properties.total || 0,
        selectedCount: countValues(toDraftValues(selection)),
        scrollTarget: this.properties.anchor ? 'group-' + this.properties.anchor : '',
      });
    },
  },
  lifetimes: {
    detached: function (this: PanelCtx) {
      if (this.__task) this.__task.cancel();
    },
  },
  methods: {
    onPickerChange: function (this: PanelCtx, event: { detail: { group: FilterGroupKey; selected: string[] } }) {
      const group = event.detail.group;
      const selected = event.detail.selected || [];
      const values = toDraftValues(this.data.draft);
      values[group] = selected.slice();
      if (group === 'resourceType') values.resourceType = selected.slice(0, 1);
      const draft: FilterSelection = {
        resourceType: values.resourceType[0] || '',
        category: values.category.slice(),
        industry: values.industry.slice(),
        street: values.street.slice(),
      };
      this.setData({ draft: draft, draftValues: values, selectedCount: countValues(values) });
      ensureTask(this).schedule(draft);
    },
    onPickerBlocked: function (event: { detail: { reason: string; limit?: number } }) {
      const detail = event.detail;
      const title = detail.reason === 'limit'
        ? '最多选择 ' + (detail.limit || 0) + ' 个'
        : '该选项暂无资源';
      wx.showToast({ title: title, icon: 'none' });
    },
    onReset: function (this: PanelCtx) {
      const empty = createEmptySelection();
      this.setData({ draft: empty, draftValues: emptyDraftValues(), selectedCount: 0 });
      ensureTask(this).schedule(empty);
    },
    onConfirm: function (this: PanelCtx) {
      this.triggerEvent('confirm', {
        selection: this.data.draft,
        total: this.data.panelTotal,
        facets: this.data.allGroups,
      });
      this.triggerEvent('close', {});
    },
    onCloseTap: function (this: PanelCtx) {
      this.triggerEvent('close', {});
    },
    onPopupChange: function (this: PanelCtx, event: { detail: { visible?: boolean } }) {
      if (!event.detail || event.detail.visible === false) this.triggerEvent('close', {});
    },
  },
});
