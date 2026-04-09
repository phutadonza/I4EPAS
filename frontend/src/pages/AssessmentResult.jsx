import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import api from '../api/axios';
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  ResponsiveContainer, Tooltip, Legend,
} from 'recharts';
import { CheckCircle, TrendingUp, TrendingDown, BarChart3, Download, FileText, Loader2 } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import StatCard from '../components/ui/StatCard';
import { CardSkeleton } from '../components/ui/Skeleton';

export default function AssessmentResult() {
  const { id } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [exporting, setExporting] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);

  const handleExportPdf = async () => {
    try {
      setExportingPdf(true);
      const response = await api.get(`/assessments/${id}/export-pdf`, {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      const disposition = response.headers['content-disposition'] || '';
      const match = disposition.match(/filename\*=UTF-8''(.+)/);
      const filename = match ? decodeURIComponent(match[1]) : `ID4MAS_Report_${id}.pdf`;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('PDF Export failed:', err);
    } finally {
      setExportingPdf(false);
    }
  };

  const handleExport = async () => {
    try {
      setExporting(true);
      const response = await api.get(`/assessments/${id}/export`, {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      const disposition = response.headers['content-disposition'] || '';
      const match = disposition.match(/filename\*=UTF-8''(.+)/);
      const filename = match ? decodeURIComponent(match[1]) : `ID4MAS_Assessment_${id}.xlsx`;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Export failed:', err);
    } finally {
      setExporting(false);
    }
  };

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

  if (isLoading) {
    return (
      <div className="p-6 lg:p-8 max-w-5xl">
        <PageHeader title="ผลการประเมิน" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6"><CardSkeleton count={3} /></div>
      </div>
    );
  }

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
  const gap = avgAsIs !== '-' && avgToBe !== '-' ? (avgToBe - avgAsIs).toFixed(2) : '-';

  return (
    <div className="p-6 lg:p-8 max-w-5xl">
      <PageHeader title="ผลการประเมิน">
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
        <button
          onClick={handleExportPdf}
          disabled={exportingPdf}
          className="btn-primary flex items-center gap-2"
          title="ดาวน์โหลดรายงาน PDF"
        >
          {exportingPdf ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <FileText size={16} />
          )}
          <span className="hidden sm:inline">{exportingPdf ? 'กำลังสร้าง PDF...' : 'PDF Report'}</span>
        </button>
        <button
          onClick={handleExport}
          disabled={exporting}
          className="btn-secondary flex items-center gap-2"
          title="ดาวน์โหลดรายงาน Excel"
        >
          {exporting ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <Download size={16} />
          )}
          <span className="hidden sm:inline">{exporting ? 'กำลังสร้างไฟล์...' : 'Excel'}</span>
        </button>
        <button onClick={() => navigate(`/assessments/${id}/priority`)} className="btn-secondary">
          จัดลำดับ OFI →
        </button>
      </PageHeader>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <StatCard icon={BarChart3} value={avgAsIs} label="คะแนนเฉลี่ย As Is" color="text-blue-600 bg-blue-50" />
        <StatCard icon={TrendingUp} value={avgToBe} label="คะแนนเฉลี่ย To Be" color="text-green-600 bg-green-50" />
        <StatCard icon={TrendingDown} value={gap} label="Gap เฉลี่ย" color="text-orange-600 bg-orange-50" />
      </div>

      {/* Radar Chart */}
      {radarData.length > 0 && (
        <div className="card mb-6">
          <h2 className="font-semibold text-gray-700 mb-4">Spider Chart — คะแนนเฉลี่ยรายหมวด</h2>
          <ResponsiveContainer width="100%" height={350}>
            <RadarChart data={radarData}>
              <PolarGrid strokeDasharray="3 3" />
              <PolarAngleAxis dataKey="category" tick={{ fontSize: 11 }} />
              <PolarRadiusAxis angle={90} domain={[0, 4]} tickCount={5} tick={{ fontSize: 10 }} />
              <Radar name="As Is" dataKey="As Is" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.15} strokeWidth={2} />
              <Radar name="To Be" dataKey="To Be" stroke="#22c55e" fill="#22c55e" fillOpacity={0.15} strokeWidth={2} />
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
                <th className="px-3 py-2.5 font-medium text-gray-600 rounded-tl-lg">รหัส</th>
                <th className="px-3 py-2.5 font-medium text-gray-600">ตัวชี้วัด</th>
                <th className="px-3 py-2.5 font-medium text-gray-600 text-center">As Is</th>
                <th className="px-3 py-2.5 font-medium text-gray-600 text-center">To Be</th>
                <th className="px-3 py-2.5 font-medium text-gray-600 text-center">Gap</th>
                <th className="px-3 py-2.5 font-medium text-gray-600 rounded-tr-lg">หลักฐาน</th>
              </tr>
            </thead>
            <tbody>
              {scores.map((s, idx) => {
                const rowGap = s.to_be_score && s.as_is_score ? s.to_be_score - s.as_is_score : null;
                return (
                  <tr key={s.score_id} className={`border-t border-gray-100 hover:bg-blue-50/50 transition-colors ${idx % 2 === 0 ? '' : 'bg-gray-50/50'}`}>
                    <td className="px-3 py-2.5 font-mono text-xs text-blue-700 font-semibold">{s.indicator?.indicator_code}</td>
                    <td className="px-3 py-2.5 text-gray-700">{s.indicator?.name_th}</td>
                    <td className="px-3 py-2.5 text-center">
                      {s.as_is_score ? (
                        <span className="inline-block w-8 h-8 leading-8 text-center rounded-full bg-blue-100 text-blue-700 font-bold text-xs">
                          {s.as_is_score}
                        </span>
                      ) : '-'}
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      {s.to_be_score ? (
                        <span className="inline-block w-8 h-8 leading-8 text-center rounded-full bg-green-100 text-green-700 font-bold text-xs">
                          {s.to_be_score}
                        </span>
                      ) : '-'}
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      {rowGap !== null ? (
                        <span className={`font-semibold ${rowGap > 0 ? 'text-orange-600' : 'text-gray-400'}`}>
                          {rowGap > 0 ? `+${rowGap}` : rowGap}
                        </span>
                      ) : '-'}
                    </td>
                    <td className="px-3 py-2.5 text-gray-500 text-xs max-w-xs truncate">{s.evidence_note || '-'}</td>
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
