// Deterministic fictional demo rows. No real organisation or personal data.
export interface ResourceRow {
  id: string;
  name: string;
  type: string;
  category: string;
  industry: string;
  district: string;
  street: string;
}

type Row = [string, string, string, string, string, string, string];

const ROWS: Row[] = [
  ['res_001', '云溪路演厅 A01', 'meeting_room', 'space_rental', 'digital_economy', 'yunxi', 'yunxi_street'],
  ['res_002', '望江会议室 B02', 'meeting_room', 'space_rental', 'smart_manufacturing', 'yunxi', 'wangjiang_street'],
  ['res_003', '青山会议室 C03', 'meeting_room', 'space_rental', 'digital_economy', 'yunxi', 'qingshan_street'],
  ['res_004', '锦屏会议室 D04', 'meeting_room', 'space_rental', 'smart_manufacturing', 'yunxi', 'jinping_street'],
  ['res_005', '云溪会议室 E05', 'meeting_room', 'space_rental', 'digital_economy', 'yunxi', 'yunxi_street'],
  ['res_006', '云溪会议室 F06', 'meeting_room', 'space_rental', 'modern_finance', 'yunxi', 'yunxi_street'],
  ['res_007', '望江会议室 G07', 'meeting_room', 'space_rental', 'modern_finance', 'yunxi', 'wangjiang_street'],
  ['res_008', '青山会议室 H08', 'meeting_room', 'space_rental', 'cultural_creative', 'yunxi', 'qingshan_street'],
  ['res_009', '锦屏会议室 J09', 'meeting_room', 'space_rental', 'cultural_creative', 'yunxi', 'jinping_street'],
  ['res_010', '临港会议室 K10', 'meeting_room', 'space_rental', 'green_energy', 'lingang', 'lingang_street'],
  ['res_011', '云溪会议室 L11', 'meeting_room', 'space_rental', 'digital_economy', 'yunxi', 'yunxi_street'],
  ['res_012', '望江会议室 M12', 'meeting_room', 'space_rental', 'smart_manufacturing', 'yunxi', 'wangjiang_street'],
  ['res_013', '青山会议室 N13', 'meeting_room', 'space_rental', 'modern_finance', 'yunxi', 'qingshan_street'],
  ['res_014', '锦屏会议室 P14', 'meeting_room', 'space_rental', 'modern_finance', 'yunxi', 'jinping_street'],
  ['res_015', '临港会议室 Q15', 'meeting_room', 'space_rental', 'cultural_creative', 'lingang', 'lingang_street'],
  ['res_016', '云溪会议室 R16', 'meeting_room', 'space_rental', 'cultural_creative', 'yunxi', 'yunxi_street'],
  ['res_017', '海州会议室 S17', 'meeting_room', 'space_rental', 'green_energy', 'lingang', 'haizhou_street'],
  ['res_018', '梧桐会议室 T18', 'meeting_room', 'space_rental', 'green_energy', 'lingang', 'wutong_street'],
  ['res_019', '云溪路演厅 U19', 'roadshow_hall', 'event_planning', 'digital_economy', 'yunxi', 'yunxi_street'],
  ['res_020', '望江路演厅 V20', 'roadshow_hall', 'event_planning', 'smart_manufacturing', 'yunxi', 'wangjiang_street'],
  ['res_021', '青山路演厅 W21', 'roadshow_hall', 'event_planning', 'digital_economy', 'yunxi', 'qingshan_street'],
  ['res_022', '临港路演厅 X22', 'roadshow_hall', 'event_planning', 'smart_manufacturing', 'lingang', 'lingang_street'],
  ['res_023', '海州路演厅 Y23', 'roadshow_hall', 'event_planning', 'digital_economy', 'lingang', 'haizhou_street'],
  ['res_024', '云溪路演厅 Z24', 'roadshow_hall', 'event_planning', 'smart_manufacturing', 'yunxi', 'yunxi_street'],
  ['res_025', '望江路演厅 A25', 'roadshow_hall', 'event_planning', 'digital_economy', 'yunxi', 'wangjiang_street'],
  ['res_026', '临港路演厅 B26', 'roadshow_hall', 'space_rental', 'modern_finance', 'lingang', 'lingang_street'],
  ['res_027', '海州路演厅 C27', 'roadshow_hall', 'space_rental', 'modern_finance', 'lingang', 'haizhou_street'],
  ['res_028', '梧桐路演厅 D28', 'roadshow_hall', 'space_rental', 'cultural_creative', 'lingang', 'wutong_street'],
  ['res_029', '东湖路演厅 E29', 'roadshow_hall', 'space_rental', 'cultural_creative', 'lingang', 'donghu_street'],
  ['res_030', '北山路演厅 F30', 'roadshow_hall', 'space_rental', 'cultural_creative', 'beishan', 'beishan_street'],
  ['res_031', '云溪工位区 G31', 'coworking_desk', 'brand_service', 'digital_economy', 'yunxi', 'yunxi_street'],
  ['res_032', '临港工位区 H32', 'coworking_desk', 'brand_service', 'smart_manufacturing', 'lingang', 'lingang_street'],
  ['res_033', '海州工位区 J33', 'coworking_desk', 'brand_service', 'digital_economy', 'lingang', 'haizhou_street'],
  ['res_034', '梧桐工位区 K34', 'coworking_desk', 'brand_service', 'digital_economy', 'lingang', 'wutong_street'],
  ['res_035', '东湖工位区 L35', 'coworking_desk', 'policy_service', 'digital_economy', 'lingang', 'donghu_street'],
  ['res_036', '云溪工位区 M36', 'coworking_desk', 'policy_service', 'digital_economy', 'yunxi', 'yunxi_street'],
  ['res_037', '北山工位区 N37', 'coworking_desk', 'policy_service', 'digital_economy', 'beishan', 'beishan_street'],
  ['res_038', '北山工位区 P38', 'coworking_desk', 'policy_service', 'smart_manufacturing', 'beishan', 'beishan_street'],
  ['res_039', '北山工位区 Q39', 'coworking_desk', 'talent_service', 'smart_manufacturing', 'beishan', 'beishan_street'],
  ['res_040', '南湖工位区 R40', 'coworking_desk', 'talent_service', 'modern_finance', 'beishan', 'nanhu_street'],
  ['res_041', '南湖工位区 S41', 'coworking_desk', 'talent_service', 'digital_economy', 'beishan', 'nanhu_street'],
  ['res_042', '南湖工位区 T42', 'coworking_desk', 'talent_service', 'green_energy', 'beishan', 'nanhu_street'],
];

export const RESOURCES: ResourceRow[] = ROWS.map(function (row) {
  return {
    id: row[0],
    name: row[1],
    type: row[2],
    category: row[3],
    industry: row[4],
    district: row[5],
    street: row[6],
  };
});
