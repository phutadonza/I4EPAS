import { useQuery, useMutation } from '@tanstack/react-query';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useState, useEffect } from 'react';
import { Save } from 'lucide-react';

export default function PriorityOFI() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [priorities, setPriorities] = useState({});
  const [success, setSuccess] = useState(false);

  const { data: scores = [] } = useQuery({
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

  // Only show indicators with a gap (as_is < to_be)
  const gapIndicators = scores.filter(
    (s) => s.as_is_score && s.to_be_score && s.to_be_score > s.as_is_score
  );

  const mutation = useMutation({
    mutationFn: (data) => api.put(`/assessments/${id}/priority`, data),
    onSuccess: () => {
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    },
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

  // Calculate preview ranking
  const ranked = gapIndicators
    .filter((s) => priorities[s.indicator_id]?.potential && priorities[s.indicator_id]?.resource)
    .map((s) => {
      const p = Number(priorities[s.indicator_id].potential);
      const r = Number(priorities[s.indicator_id].resource);
      return { ...s, potential: p, resource: r, ratio: r > 0 ? (p / r).toFixed(2) : 0 };
    })
    .sort((a, b) => b.ratio - a.ratio);

  return (
    <div className="p-8 max-w-5xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-800">จัดลำดับโอกาสเพื่อการปรับปรุง (OFI)</h1>
          <p className="text-sm text-gray-500 mt-0.5">ให้คะแนน Potential (1-5) และ Resource (1-5) สำหรับตัวชี้วัดที่มี Gap</p>
        </div>
        <button onClick={handleSave} disabled={mutation.isPending} className="btn-primary flex items-center gap-2">
          <Save size={16} />
          {mutation.isPending ? 'กำลังบันทึก...' : 'บันทึก'}
        </button>
      </div>

      {success && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg mb-4 text-sm">
          บันทึกสำเร็จ
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Input section */}
        <div className="card">
          <h2 className="font-semibold text-gray-700 mb-4">ตัวชี้วัดที่มี Gap</h2>
          {gapIndicators.length === 0 ? (
            <p className="text-gray-500 text-sm">ไม่มีตัวชี้วัดที่มี Gap กรุณากรอกคะแนนแบบประเมินก่อน</p>
          ) : (
            <div className="space-y-4">
              {gapIndicators.map((s) => {
                const p = priorities[s.indicator_id] || {};
                return (
                  <div key={s.indicator_id} className="border border-gray-200 rounded-lg p-3">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-xs font-bold bg-blue-100 text-blue-700 px-2 py-0.5 rounded">
                        {s.indicator?.indicator_code}
                      </span>
                      <span className="text-sm text-gray-700 font-medium">{s.indicator?.name_th}</span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-gray-500 mb-3">
                      <span>As Is: <b className="text-blue-600">{s.as_is_score}</b></span>
                      <span>→</span>
                      <span>To Be: <b className="text-green-600">{s.to_be_score}</b></span>
                      <span className="text-orange-500 font-semibold">Gap: +{s.to_be_score - s.as_is_score}</span>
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
          <h2 className="font-semibold text-gray-700 mb-4">ลำดับความสำคัญ (P/R Ratio)</h2>
          <p className="text-xs text-gray-500 mb-4">P/R Ratio = Potential ÷ Resource — ค่าสูงควรทำก่อน</p>
          {ranked.length === 0 ? (
            <p className="text-gray-500 text-sm">กรอกค่า Potential และ Resource เพื่อดูลำดับ</p>
          ) : (
            <div className="space-y-2">
              {ranked.map((item, idx) => (
                <div key={item.indicator_id} className={`flex items-center gap-3 p-3 rounded-lg ${idx === 0 ? 'bg-yellow-50 border border-yellow-200' : 'bg-gray-50'}`}>
                  <span className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${idx === 0 ? 'bg-yellow-400 text-white' : idx === 1 ? 'bg-gray-400 text-white' : idx === 2 ? 'bg-amber-600 text-white' : 'bg-gray-200 text-gray-600'}`}>
                    {idx + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800 truncate">{item.indicator?.name_th}</p>
                    <p className="text-xs text-gray-500">P={item.potential} / R={item.resource}</p>
                  </div>
                  <span className="text-sm font-bold text-blue-700 shrink-0">{item.ratio}</span>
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
