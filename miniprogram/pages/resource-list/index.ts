import type { FacetGroup, FilterGroupKey, FilterSelection } from '../../types/filter';
import { RESOURCES } from '../../mock/resources';
import { DISTRICTS, INDUSTRIES, RESOURCE_TYPES, STREETS } from '../../mock/catalog';
import { requestFacets } from '../../services/facets-api';
import { queryResources } from '../../services/resource-api';
import {
  createEmptySelection,
  filterStore,
  fromPageParams,
  buildSharePath,
} from '../../stores/resource-filter';

interface ListItem {
  id: string;
  name: string;
  typeLabel: string;
  industryLabel: string;
  streetLabel: string;
}

interface PageData {
  items: ListItem[];
  listTotal: number;
  chips: Array<{ key: string; group: string; groupTitle: string; label: string; value: string }>;
  filterCount: number;
  panelVisible: boolean;
  panelAnchor: string;
  selection: FilterSelection;
  facets: FacetGroup[];
  facetTotal: number;
  refreshCount: number;
  lastReason: string;
  listLoading: boolean;
}

interface PageCtx {
  data: PageData;
  setData(patch: Partial<PageData>): void;
  reloadList(reason: string): void;
}

function labelOf(items: Array<{ value: string; label: string }>, value: string): string {
  const hit = items.filter(function (item) { return item.value === value; })[0];
  return hit ? hit.label : value;
}

function toView(item: { id: string; name: string; type: string; industry: string; district: string; street: string }): ListItem {
  const districtLabel = labelOf(DISTRICTS, item.district);
  return {
    id: item.id,
    name: item.name,
    typeLabel: labelOf(RESOURCE_TYPES, item.type),
    industryLabel: labelOf(INDUSTRIES, item.industry),
    streetLabel: districtLabel + ' · ' + labelOf(STREETS, item.street),
  };
}

let offChange: (() => void) | null = null;
let offRefresh: (() => void) | null = null;

Page({
  data: {
    items: [],
    listTotal: 0,
    chips: [],
    filterCount: 0,
    panelVisible: false,
    panelAnchor: '',
    selection: createEmptySelection(),
    facets: [],
    facetTotal: 0,
    refreshCount: 0,
    lastReason: 'load',
    listLoading: true,
  },

  onLoad: function (this: PageCtx, options: Record<string, string>) {
    if (offChange) offChange();
    if (offRefresh) offRefresh();
    const restored = fromPageParams(options || {});
    filterStore.hydrate(restored);
    const page = this;
    offChange = filterStore.onChange(function (snapshot) {
      page.setData({
        chips: snapshot.chips as PageData['chips'],
        filterCount: snapshot.selectedCount,
        selection: snapshot.selection,
      });
    });
    offRefresh = filterStore.onRefresh(function (reason) {
      page.reloadList(reason);
    });
    const openPanel = !!(options && options.open === '1');
    const anchor = (options && options.anchor) || '';
    requestFacets(restored).then(function (payload) {
      filterStore.setFacets(payload);
      page.setData({
        facets: payload.groups,
        facetTotal: payload.total,
        selection: restored,
        panelAnchor: anchor,
      });
      page.reloadList('load');
      if (openPanel) page.setData({ panelVisible: true });
    });
  },

  onUnload: function () {
    if (offChange) offChange();
    if (offRefresh) offRefresh();
    offChange = null;
    offRefresh = null;
  },

  reloadList: function (this: PageCtx, reason: string) {
    const result = queryResources(filterStore.selection, RESOURCES);
    this.setData({
      items: result.items.map(toView),
      listTotal: result.total,
      refreshCount: this.data.refreshCount + 1,
      lastReason: reason,
      listLoading: false,
    });
  },

  onOpenPanel: function (this: PageCtx) {
    this.setData({ panelVisible: true, panelAnchor: '' });
  },

  onPanelClose: function (this: PageCtx) {
    this.setData({ panelVisible: false });
  },

  onPanelConfirm: function (this: PageCtx, event: { detail: { selection: FilterSelection; total: number; facets: FacetGroup[] } }) {
    const detail = event.detail;
    filterStore.confirm(detail.selection, {
      groups: detail.facets,
      total: detail.total,
      fetchedAt: Date.now(),
    });
    this.setData({ panelVisible: false, facetTotal: detail.total, facets: detail.facets });
  },

  onChipClose: function (this: PageCtx, event: { currentTarget: { dataset: { group?: FilterGroupKey; value?: string } } }) {
    const dataset = event.currentTarget.dataset;
    if (!dataset.group || !dataset.value) return;
    filterStore.removeCondition(dataset.group, dataset.value);
  },

  onClearAll: function (this: PageCtx) {
    filterStore.reset();
    this.setData({ panelVisible: false });
  },

  onShareAppMessage: function () {
    return {
      title: '会员资源筛选结果',
      path: buildSharePath('pages/resource-list/index', filterStore.selection),
    };
  },
});
