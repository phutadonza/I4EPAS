import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  ResponsiveContainer, Tooltip, Legend,
} from 'recharts';
import { CheckCircle } from 'lucide-react';

export default function AssessmentResult() {
  const { id } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: assessment } = useQuery({
    queryKey: ['assessment', id],
    queryFn: () => api.get(`/assessments/${id}`).then((r) => r.data),
  });

  const { data: scores = [], isLoading } = useQuery({
    queryKey: ['scores', id],
    queryFn: () => api.get(`/assessments/${id}/scores`).then((r) => r.data),
  });

  const completeMutation = useMutation({
    mutationFn: () => api.patch(`/assessments/${id}/complete`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['assessment', id] }),
  });

  if (isLoading) return <div className="p-8 text-gray-500">กำลังโหลด...</div>;

  // Group scores by category
  const categoryMap = {};
  scores.forEach((s) => {
    const catId = s.indicator?.category?.category_id;
    const catName = s.indicator?.category?.name_th;
    if (!catId) return;
    if (!categoryMap[catId]) categoryMap[catId] = { name: catName, asIs: [], toBe: [] };
    if (s.as_is_score) categoryMap[catId].asIs.push(s.as_is_score);
    if (s.to_be_score) categoryMap[catId].toBe.push(s.to_be_score);
  });

  const radarData = Object.values(categoryMap).map((c) => ({
    category: c.name,
    'As Is': c.asIs.length ? (c.asIs.reduce((a, b) => a + b, 0) / c.asIs.length).toFixed(2) : 0,
    'To Be': c.toBe.length ? (c.toBe.reduce((a, b) => a + b, 0) / c.toBe.length).toFixed(2) : 0,
  }));

  const totalAsIs = scores.filter((s) => s.as_is_score).reduce((a, b) => a + b.as_is_score, 0);
  const totalToBe = scores.filter((s) => s.to_be_score).reduce((a, b) => a + b.to_be_score, 0);
  const countAsIs = scores.filter((s) => s.as_is_score).length;
  const countToBe = scores.filter((s) => s.to_be_score).length;
  const avgAsIs = countAsIs > 0 ? (totalAsIs / countAsIs).toFixed(2) : '-';
  const avgToBe = countToBe > 0 ? (totalToBe / countToBe).toFixed(2) : '-';

  return (
    <div className="p-8 max-w-5xl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-gray-800">ผลการประเมิน</h1>
        <div className="flex gap-2">
          {assessment?.status !== 'completed' && (
            <button
              onClick={() => completeMutation.mutate()}
              disabled={completeMutation.isPending}
              className="btn-primary flex items-center gap-2"
            >
              <CheckCircle size={16} />
              {completeMutation.isPending ? 'กำลังบันทึก...' : 'ยืนยันการประเมิน'}
            </button>
          )}
          <button onClick={() => navigate(`/assessments/${id}/priority`)} className="btn-secondary">
            จัดลำดับ OFI →
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="card text-center">
          <div className="text-3xl font-bold text-blue-600">{avgAsIs}</div>
          <div className="text-sm text-gray-500 mt-1">คะแนนเฉลี่ย As Is</div>
        </div>
        <div className="card text-center">
          <div className="text-3xl font-bold text-green-600">{avgToBe}</div>
          <div className="text-sm text-gray-500 mt-1">คะแนนเฉลี่ย To Be</div>
        </div>
        <div className="card text-center">
          <div className="text-3xl font-bold text-orange-600">
            {avgAsIs !== '-' && avgToBe !== '-' ? (avgToBe - avgAsIs).toFixed(2) : '-'}
          </div>
          <div className="text-sm text-gray-500 mt-1">Gap เฉลี่ย</div>
        </div>
      </div>

      {/* Radar Chart */}
      {radarData.length > 0 && (
        <div className="card mb-6">
          <h2 className="font-semibold text-gray-700 mb-4">Spider Chart — คะแนนเฉลี่ยรายหมวด</h2>
          <ResponsiveContainer width="100%" height={350}>
            <RadarChart data={radarData}>
              <PolarGrid />
              <PolarAngleAxis dataKey="category" tick={{ fontSize: 11 }} />
              <PolarRadiusAxis angle={90} domain={[0, 4]} tickCount={5} tick={{ fontSize: 10 }} />
              <Radar name="As Is" dataKey="As Is" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.2} />
              <Radar name="To Be" dataKey="To Be" stroke="#22c55e" fill="#22c55e" fillOpacity={0.2} />
              <Tooltip />
              <Legend />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Score Table */}
      <div className="card">
        <h2 className="font-semibold text-gray-700 mb-4">คะแนนรายตัวชี้วัด</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-left">
                <th className="px-3 py-2 font-medium text-gray-600">รหัส</th>
                <th className="px-3 py-2 font-medium text-gray-600">ตัวชี้วัด</th>
                <th className="px-3 py-2 font-medium text-gray-600 text-center">As Is</th>
                <th className="px-3 py-2 font-medium text-gray-600 text-center">To Be</th>
                <th className="px-3 py-2 font-medium text-gray-600 text-center">Gap</th>
                <th className="px-3 py-2 font-medium text-gray-600">หลักฐาน</th>
              </tr>
            </thead>
            <tbody>
              {scores.map((s) => {
                const gap = s.to_be_score && s.as_is_score ? s.to_be_score - s.as_is_score : null;
                return (
                  <tr key={s.score_id} className="border-t border-gray-100 hover:bg-gray-50">
                    <td className="px-3 py-2 font-mono text-xs text-blue-700">{s.indicator?.indicator_code}</td>
                    <td className="px-3 py-2 text-gray-700">{s.indicator?.name_th}</td>
                    <td className="px-3 py-2 text-center">
                      {s.as_is_score ? (
                        <span className="inline-block w-7 h-7 leading-7 text-center rounded-full bg-blue-100 text-blue-700 font-bold text-xs">
                          {s.as_is_score}
                        </span>
                      ) : '-'}
                    </td>
                    <td className="px-3 py-2 text-center">
                      {s.to_be_score ? (
                        <span className="inline-block w-7 h-7 leading-7 text-center rounded-full bg-green-100 text-green-700 font-bold text-xs">
                          {s.to_be_score}
                        </span>
                      ) : '-'}
                    </td>
                    <td className="px-3 py-2 text-center">
                      {gap !== null ? (
                        <span className={`font-semibold ${gap > 0 ? 'text-orange-600' : 'text-gray-400'}`}>
                          {gap > 0 ? `+${gap}` : gap}
                        </span>
                      ) : '-'}
                    </td>
                    <td className="px-3 py-2 text-gray-500 text-xs max-w-xs truncate">{s.evidence_note || '-'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
