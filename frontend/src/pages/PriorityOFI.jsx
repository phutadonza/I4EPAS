import { useQuery, useMutation } from '@tanstack/react-query';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useState, useEffect } from 'react';
import { Save, Loader2, Trophy, Target } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import Badge from '../components/ui/Badge';
import { useToast } from '../components/ui/Toast';
import { CardSkeleton } from '../components/ui/Skeleton';

const MEDAL_STYLES = [
  'bg-yellow-400 text-white shadow-md',
  'bg-gray-400 text-white',
  'bg-amber-600 text-white',
];

export default function PriorityOFI() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [priorities, setPriorities] = useState({});

  const { data: scores = [], isLoading } = useQuery({
    queryKey: ['scores', id],
    queryFn: () => api.get(`/assessments/${id}/scores`).then((r) => r.data),
  });

  const { data: existing = [] } = useQuery({
    queryKey: ['priority', id],
    queryFn: () => api.get(`/assessments/${id}/priority`).then((r) => r.data),
  });

  useEffect(() => {
    const map = {};
    existing.forEach((p) => {
      map[p.indicator_id] = { potential: p.potential || '', resource: p.resource || '' };
    });
    setPriorities(map);
  }, [existing]);

  const gapIndicators = scores.filter(
    (s) => s.as_is_score && s.to_be_score && s.to_be_score > s.as_is_score
  );

  const mutation = useMutation({
    mutationFn: (data) => api.put(`/assessments/${id}/priority`, data),
    onSuccess: () => toast('บันทึกสำเร็จ', 'success'),
    onError: () => toast('เกิดข้อผิดพลาด', 'error'),
  });

  function handleSave() {
    const payload = gapIndicators
      .filter((s) => priorities[s.indicator_id]?.potential && priorities[s.indicator_id]?.resource)
      .map((s) => ({
        indicator_id: s.indicator_id,
        potential: Number(priorities[s.indicator_id].potential),
        resource: Number(priorities[s.indicator_id].resource),
      }));
    mutation.mutate(payload);
  }

  const ranked = gapIndicators
    .filter((s) => priorities[s.indicator_id]?.potential && priorities[s.indicator_id]?.resource)
    .map((s) => {
      const p = Number(priorities[s.indicator_id].potential);
      const r = Number(priorities[s.indicator_id].resource);
      return { ...s, potential: p, resource: r, ratio: r > 0 ? (p / r).toFixed(2) : 0 };
    })
    .sort((a, b) => b.ratio - a.ratio);

  if (isLoading) {
    return (
      <div className="p-6 lg:p-8 max-w-5xl">
        <PageHeader title="จัดลำดับโอกาสเพื่อการปรับปรุง (OFI)" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6"><CardSkeleton count={2} /></div>
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 max-w-5xl">
      <PageHeader
        title="จัดลำดับโอกาสเพื่อการปรับปรุง (OFI)"
        subtitle="ให้คะแนน Potential (1-5) และ Resource (1-5) สำหรับตัวชี้วัดที่มี Gap"
      >
        <button onClick={handleSave} disabled={mutation.isPending} className="btn-primary flex items-center gap-2">
          {mutation.isPending ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
          {mutation.isPending ? 'กำลังบันทึก...' : 'บันทึก'}
        </button>
      </PageHeader>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Input section */}
        <div className="card">
          <h2 className="font-semibold text-gray-700 mb-4 flex items-center gap-2">
            <Target size={18} className="text-blue-500" />
            ตัวชี้วัดที่มี Gap
          </h2>
          {gapIndicators.length === 0 ? (
            <p className="text-gray-500 text-sm py-4">ไม่มีตัวชี้วัดที่มี Gap กรุณากรอกคะแนนแบบประเมินก่อน</p>
          ) : (
            <div className="space-y-4">
              {gapIndicators.map((s) => {
                const p = priorities[s.indicator_id] || {};
                const gap = s.to_be_score - s.as_is_score;
                return (
                  <div key={s.indicator_id} className="border border-gray-200 rounded-lg p-4 hover:border-blue-200 transition-colors">
                    <div className="flex items-center gap-2 mb-2">
                      <Badge variant="info">{s.indicator?.indicator_code}</Badge>
                      <span className="text-sm text-gray-700 font-medium">{s.indicator?.name_th}</span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-gray-500 mb-3">
                      <span>As Is: <b className="text-blue-600">{s.as_is_score}</b></span>
                      <span className="text-gray-300">→</span>
                      <span>To Be: <b className="text-green-600">{s.to_be_score}</b></span>
                      <Badge variant="warning">Gap: +{gap}</Badge>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="label text-xs">Potential (1-5)</label>
                        <select
                          className="input text-sm"
                          value={p.potential || ''}
                          onChange={(e) => setPriorities((prev) => ({ ...prev, [s.indicator_id]: { ...prev[s.indicator_id], potential: e.target.value } }))}
                        >
                          <option value="">-</option>
                          {[1,2,3,4,5].map((v) => <option key={v} value={v}>{v}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="label text-xs">Resource (1-5)</label>
                        <select
                          className="input text-sm"
                          value={p.resource || ''}
                          onChange={(e) => setPriorities((prev) => ({ ...prev, [s.indicator_id]: { ...prev[s.indicator_id], resource: e.target.value } }))}
                        >
                          <option value="">-</option>
                          {[1,2,3,4,5].map((v) => <option key={v} value={v}>{v}</option>)}
                        </select>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Ranking section */}
        <div className="card">
          <h2 className="font-semibold text-gray-700 mb-4 flex items-center gap-2">
            <Trophy size={18} className="text-yellow-500" />
            ลำดับความสำคัญ (P/R Ratio)
          </h2>
          <p className="text-xs text-gray-500 mb-4">P/R Ratio = Potential / Resource — ค่าสูงควรทำก่อน</p>
          {ranked.length === 0 ? (
            <p className="text-gray-400 text-sm py-4">กรอกค่า Potential และ Resource เพื่อดูลำดับ</p>
          ) : (
            <div className="space-y-2">
              {ranked.map((item, idx) => (
                <div
                  key={item.indicator_id}
                  className={`flex items-center gap-3 p-3 rounded-lg transition-all duration-200 ${
                    idx === 0 ? 'bg-yellow-50 border border-yellow-200 shadow-sm' : 'bg-gray-50 hover:bg-gray-100'
                  }`}
                >
                  <span className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${MEDAL_STYLES[idx] || 'bg-gray-200 text-gray-600'}`}>
                    {idx + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800 truncate">{item.indicator?.name_th}</p>
                    <p className="text-xs text-gray-500">P={item.potential} / R={item.resource}</p>
                  </div>
                  <span className="text-sm font-bold text-blue-700 bg-blue-50 px-2 py-1 rounded shrink-0">{item.ratio}</span>
                </div>
              ))}
            </div>
          )}
          <button onClick={() => navigate(`/assessments/${id}/plans`)} className="btn-secondary w-full mt-4 text-sm">
            วางแผนปรับปรุง →
          </button>
        </div>
      </div>
    </div>
  );
}
