import { useQuery } from '@tanstack/react-query';
import api from '../api/axios';
import { Users, Building2, ClipboardCheck, TrendingUp } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import StatCard from '../components/ui/StatCard';
import Badge from '../components/ui/Badge';
import { StatSkeleton, TableSkeleton } from '../components/ui/Skeleton';

export default function AdminDashboard() {
  const { data: stats, isLoading: statsLoading } = useQuery({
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
    <div className="p-6 lg:p-8 max-w-6xl">
      <PageHeader title="Admin Dashboard" subtitle="ภาพรวมการใช้งานระบบ" />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {statsLoading ? (
          <StatSkeleton count={4} />
        ) : (
          statCards.map((s) => (
            <StatCard key={s.label} icon={s.icon} value={s.value} label={s.label} color={s.color} />
          ))
        )}
      </div>

      <div className="card">
        <h2 className="font-semibold text-gray-700 mb-4">สถานประกอบการทั้งหมด</h2>
        {isLoading ? (
          <TableSkeleton rows={5} cols={5} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-left">
                  <th className="px-3 py-2.5 font-medium text-gray-600 rounded-tl-lg">#</th>
                  <th className="px-3 py-2.5 font-medium text-gray-600">ชื่อสถานประกอบการ</th>
                  <th className="px-3 py-2.5 font-medium text-gray-600 hidden md:table-cell">เจ้าของ</th>
                  <th className="px-3 py-2.5 font-medium text-gray-600 hidden lg:table-cell">จังหวัด</th>
                  <th className="px-3 py-2.5 font-medium text-gray-600 hidden sm:table-cell">ขนาด</th>
                  <th className="px-3 py-2.5 font-medium text-gray-600 hidden lg:table-cell">พนักงาน</th>
                  <th className="px-3 py-2.5 font-medium text-gray-600 rounded-tr-lg">ประเมินล่าสุด</th>
                </tr>
              </thead>
              <tbody>
                {orgs.map((org, idx) => (
                  <tr key={org.org_id} className={`border-t border-gray-100 hover:bg-blue-50/50 transition-colors ${idx % 2 === 0 ? '' : 'bg-gray-50/30'}`}>
                    <td className="px-3 py-2.5 text-gray-400">{idx + 1}</td>
                    <td className="px-3 py-2.5">
                      <div className="font-medium text-gray-800">{org.name_th}</div>
                      {org.name_en && <div className="text-xs text-gray-500">{org.name_en}</div>}
                    </td>
                    <td className="px-3 py-2.5 text-gray-600 hidden md:table-cell">
                      {org.user?.first_name} {org.user?.last_name}
                      <div className="text-xs text-gray-400">{org.user?.email}</div>
                    </td>
                    <td className="px-3 py-2.5 text-gray-600 hidden lg:table-cell">{org.office_province || '-'}</td>
                    <td className="px-3 py-2.5 hidden sm:table-cell">
                      {org.business_size ? (
                        <Badge variant="gray">{org.business_size}</Badge>
                      ) : '-'}
                    </td>
                    <td className="px-3 py-2.5 text-gray-600 hidden lg:table-cell">{org.employee_count?.toLocaleString() || '-'}</td>
                    <td className="px-3 py-2.5">
                      {org.assessments?.[0] ? (
                        <div className="flex items-center gap-2">
                          <span className="text-xs">พ.ศ. {org.assessments[0].assessment_year}</span>
                          <Badge variant={org.assessments[0].status === 'completed' ? 'completed' : 'draft'}>
                            {org.assessments[0].status === 'completed' ? 'เสร็จ' : 'ร่าง'}
                          </Badge>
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
