import { useQuery } from '@tanstack/react-query';
import api from '../api/axios';
import { Users, Building2, ClipboardCheck, TrendingUp } from 'lucide-react';

export default function AdminDashboard() {
  const { data: stats } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: () => api.get('/admin/stats').then((r) => r.data),
  });

  const { data: orgs = [], isLoading } = useQuery({
    queryKey: ['admin-orgs'],
    queryFn: () => api.get('/admin/organizations').then((r) => r.data),
  });

  const statCards = [
    { label: 'สถานประกอบการ', value: stats?.totalOrgs ?? '-', icon: Building2, color: 'text-blue-600 bg-blue-50' },
    { label: 'สมาชิกทั้งหมด', value: stats?.totalUsers ?? '-', icon: Users, color: 'text-purple-600 bg-purple-50' },
    { label: 'การประเมินทั้งหมด', value: stats?.totalAssessments ?? '-', icon: ClipboardCheck, color: 'text-orange-600 bg-orange-50' },
    { label: 'ประเมินเสร็จสิ้น', value: stats?.completedAssessments ?? '-', icon: TrendingUp, color: 'text-green-600 bg-green-50' },
  ];

  return (
    <div className="p-8 max-w-6xl">
      <h1 className="text-xl font-bold text-gray-800 mb-6">Admin Dashboard</h1>

      <div className="grid grid-cols-4 gap-4 mb-8">
        {statCards.map((s) => (
          <div key={s.label} className="card flex items-center gap-4">
            <div className={`p-3 rounded-xl ${s.color}`}>
              <s.icon size={20} />
            </div>
            <div>
              <div className="text-2xl font-bold text-gray-800">{s.value}</div>
              <div className="text-xs text-gray-500">{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="card">
        <h2 className="font-semibold text-gray-700 mb-4">สถานประกอบการทั้งหมด</h2>
        {isLoading ? (
          <p className="text-gray-500 text-sm">กำลังโหลด...</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-left">
                  <th className="px-3 py-2 font-medium text-gray-600">#</th>
                  <th className="px-3 py-2 font-medium text-gray-600">ชื่อสถานประกอบการ</th>
                  <th className="px-3 py-2 font-medium text-gray-600">เจ้าของ</th>
                  <th className="px-3 py-2 font-medium text-gray-600">จังหวัด</th>
                  <th className="px-3 py-2 font-medium text-gray-600">ขนาด</th>
                  <th className="px-3 py-2 font-medium text-gray-600">พนักงาน</th>
                  <th className="px-3 py-2 font-medium text-gray-600">ประเมินล่าสุด</th>
                </tr>
              </thead>
              <tbody>
                {orgs.map((org, idx) => (
                  <tr key={org.org_id} className="border-t border-gray-100 hover:bg-gray-50">
                    <td className="px-3 py-2 text-gray-400">{idx + 1}</td>
                    <td className="px-3 py-2">
                      <div className="font-medium text-gray-800">{org.name_th}</div>
                      {org.name_en && <div className="text-xs text-gray-500">{org.name_en}</div>}
                    </td>
                    <td className="px-3 py-2 text-gray-600">
                      {org.user?.first_name} {org.user?.last_name}
                      <div className="text-xs text-gray-400">{org.user?.email}</div>
                    </td>
                    <td className="px-3 py-2 text-gray-600">{org.office_province || '-'}</td>
                    <td className="px-3 py-2">
                      {org.business_size ? (
                        <span className="text-xs bg-gray-100 text-gray-700 px-2 py-0.5 rounded capitalize">
                          {org.business_size}
                        </span>
                      ) : '-'}
                    </td>
                    <td className="px-3 py-2 text-gray-600">{org.employee_count?.toLocaleString() || '-'}</td>
                    <td className="px-3 py-2">
                      {org.assessments?.[0] ? (
                        <div>
                          <span className="text-xs">พ.ศ. {org.assessments[0].assessment_year}</span>
                          <span className={`ml-2 ${org.assessments[0].status === 'completed' ? 'badge-completed' : 'badge-draft'}`}>
                            {org.assessments[0].status === 'completed' ? 'เสร็จ' : 'ร่าง'}
                          </span>
                        </div>
                      ) : <span className="text-gray-400 text-xs">ยังไม่ประเมิน</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
