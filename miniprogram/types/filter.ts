export type FilterGroupKey = 'resourceType' | 'category' | 'industry' | 'street';

export interface FacetOption {
  value: string;
  label: string;
  count: number;
  disabled: boolean;
  district?: string;
}

export interface FacetGroup {
  key: FilterGroupKey;
  title: string;
  mode: 'single' | 'multi';
  limit: number;
  options: FacetOption[];
}

export interface FacetsPayload {
  groups: FacetGroup[];
  total: number;
  fetchedAt: number;
}

export interface FilterSelection {
  resourceType: string;
  category: string[];
  industry: string[];
  street: string[];
}

export interface FilterChip {
  key: string;
  group: FilterGroupKey;
  groupTitle: string;
  value: string;
  label: string;
}

export interface StreetSection {
  district: string;
  districtLabel: string;
  options: FacetOption[];
}
