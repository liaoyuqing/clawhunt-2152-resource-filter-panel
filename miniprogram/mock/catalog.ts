export interface CatalogItem {
  value: string;
  label: string;
  district?: string;
}

export const RESOURCE_TYPES: CatalogItem[] = [
  { value: 'meeting_room', label: '会议室' },
  { value: 'roadshow_hall', label: '路演厅' },
  { value: 'coworking_desk', label: '共享工位' },
  { value: 'live_studio', label: '直播间' },
];

export const CATEGORIES: CatalogItem[] = [
  { value: 'space_rental', label: '空间租赁' },
  { value: 'event_planning', label: '活动策划' },
  { value: 'brand_service', label: '品牌服务' },
  { value: 'policy_service', label: '政策咨询' },
  { value: 'talent_service', label: '人才服务' },
  { value: 'finance_service', label: '财税服务' },
];

export const INDUSTRIES: CatalogItem[] = [
  { value: 'digital_economy', label: '数字经济' },
  { value: 'smart_manufacturing', label: '智能制造' },
  { value: 'modern_finance', label: '现代金融' },
  { value: 'cultural_creative', label: '文化创意' },
  { value: 'green_energy', label: '绿色能源' },
  { value: 'biomedicine', label: '生物医药' },
];

export const DISTRICTS: CatalogItem[] = [
  { value: 'yunxi', label: '云溪区' },
  { value: 'lingang', label: '临港区' },
  { value: 'beishan', label: '北山区' },
];

export const STREETS: CatalogItem[] = [
  { value: 'yunxi_street', label: '云溪街道', district: 'yunxi' },
  { value: 'wangjiang_street', label: '望江街道', district: 'yunxi' },
  { value: 'qingshan_street', label: '青山街道', district: 'yunxi' },
  { value: 'jinping_street', label: '锦屏街道', district: 'yunxi' },
  { value: 'lingang_street', label: '临港街道', district: 'lingang' },
  { value: 'haizhou_street', label: '海州街道', district: 'lingang' },
  { value: 'wutong_street', label: '梧桐街道', district: 'lingang' },
  { value: 'donghu_street', label: '东湖街道', district: 'lingang' },
  { value: 'beishan_street', label: '北山街道', district: 'beishan' },
  { value: 'nanhu_street', label: '南湖街道', district: 'beishan' },
  { value: 'xingang_street', label: '新港街道', district: 'beishan' },
];

export function districtLabel(district: string): string {
  const hit = DISTRICTS.filter(function (item) { return item.value === district; })[0];
  return hit ? hit.label : district;
}
