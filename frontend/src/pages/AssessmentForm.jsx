import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useState, useEffect } from 'react';
import { Save, ChevronDown, ChevronUp, Info } from 'lucide-react';

const LEVEL_COLORS = ['', 'bg-red-100 text-red-700', 'bg-yellow-100 text-yellow-700', 'bg-blue-100 text-blue-700', 'bg-green-100 text-green-700'];

function LevelSelector({ value, onChange, levels, label }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <label className="label">{label}</label>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={`w-full input text-left flex items-center justify-between ${value ? LEVEL_COLORS[value] : ''}`}
      >
        <span>{value ? `Level ${value} — ${levels.find((l) => l.level_number === value)?.name_en || ''}` : '-- เลือกระดับ --'}</span>
        {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </button>
      {open && (
        <div className="absolute z-10 left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden">
          {levels.map((lv) => (
            <button
              key={lv.level_number}
              type="button"
              className={`w-full text-left px-4 py-3 hover:bg-gray-50 border-b last:border-0 ${LEVEL_COLORS[lv.level_number]}`}
              onClick={() => { onChange(lv.level_number); setOpen(false); }}
            >
              <div className="font-medium text-sm">Level {lv.level_number} — {lv.name_en}</div>
              <div className="text-xs text-gray-600 mt-0.5">{lv.description_th}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AssessmentForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [scores, setScores] = useState({});
  const [activeCategory, setActiveCategory] = useState(0);
  const [success, setSuccess] = useState(false);

  const { data: categories = [] } = useQuery({
    queryKey: ['master'],
    queryFn: () => api.get('/master/categories').then((r) => r.data),
  });

  const { data: existingScores = [] } = useQuery({
    queryKey: ['scores', id],
    queryFn: () => api.get(`/assessments/${id}/scores`).then((r) => r.data),
    enabled: !!id,
  });

  useEffect(() => {
    if (existingScores.length > 0) {
      const map = {};
      existingScores.forEach((s) => {
        map[s.indicator_id] = {
          as_is_score: s.as_is_score,
          to_be_score: s.to_be_score,
          evidence_note: s.evidence_note || '',
        };
      });
      setScores(map);
    }
  }, [existingScores]);

  const qc = useQueryClient();

  const mutation = useMutation({
    mutationFn: (data) => api.put(`/assessments/${id}/scores`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['scores', id] });
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    },
  });

  function handleSave() {
    const payload = Object.entries(scores).map(([indicator_id, v]) => ({
      indicator_id: Number(indicator_id),
      as_is_score: v.as_is_score || null,
      to_be_score: v.to_be_score || null,
      evidence_note: v.evidence_note || '',
    }));
    mutation.mutate(payload);
  }

  function updateScore(indicatorId, field, value) {
    setScores((prev) => ({
      ...prev,
      [indicatorId]: { ...prev[indicatorId], [field]: value },
    }));
  }

  const cat = categories[activeCategory];

  return (
    <div className="p-8 max-w-5xl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-gray-800">แบบประเมิน ID4MAS</h1>
        <div className="flex gap-2">
          <button onClick={handleSave} disabled={mutation.isPending} className="btn-primary flex items-center gap-2">
            <Save size={16} />
            {mutation.isPending ? 'กำลังบันทึก...' : 'บันทึก'}
          </button>
          <button onClick={() => navigate(`/assessments/${id}/result`)} className="btn-secondary">
            ดูผลการประเมิน →
          </button>
        </div>
      </div>

      {success && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg mb-4 text-sm">
          บันทึกคะแนนสำเร็จ
        </div>
      )}

      {/* Category Tabs */}
      <div className="flex gap-1 mb-6 bg-gray-100 p-1 rounded-xl overflow-x-auto">
        {categories.map((c, i) => (
          <button
            key={c.category_id}
            onClick={() => setActiveCategory(i)}
            className={`flex-shrink-0 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeCategory === i ? 'bg-white shadow text-blue-700' : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            หมวด {c.category_number}: {c.name_th}
          </button>
        ))}
      </div>

      {cat && (
        <div className="space-y-4">
          <div className="text-sm text-gray-500 mb-4">{cat.description}</div>
          {cat.indicators.map((ind) => {
            const s = scores[ind.indicator_id] || {};
            return (
              <div key={ind.indicator_id} className="card">
                <div className="flex items-start gap-3 mb-4">
                  <span className="text-xs font-bold text-white bg-blue-600 rounded-md px-2 py-1 mt-0.5 shrink-0">
                    {ind.indicator_code}
                  </span>
                  <div>
                    <p className="font-medium text-gray-800 text-sm">{ind.name_th}</p>
                    {ind.description && (
                      <p className="text-xs text-gray-500 mt-0.5 flex items-center gap-1">
                        <Info size={10} /> {ind.description}
                      </p>
                    )}
                  </div>
                </div>

                {/* Levels Reference */}
                <div className="grid grid-cols-4 gap-2 mb-4">
                  {ind.levels.map((lv) => (
                    <div key={lv.level_number} className={`rounded-lg p-2 text-xs ${LEVEL_COLORS[lv.level_number]}`}>
                      <div className="font-semibold mb-0.5">Level {lv.level_number}: {lv.name_en}</div>
                      <div className="text-xs opacity-80 leading-relaxed">{lv.description_th}</div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <LevelSelector
                    label="As Is (สภาพปัจจุบัน)"
                    value={s.as_is_score}
                    onChange={(v) => updateScore(ind.indicator_id, 'as_is_score', v)}
                    levels={ind.levels}
                  />
                  <LevelSelector
                    label="To Be (เป้าหมาย 1-3 ปี)"
                    value={s.to_be_score}
                    onChange={(v) => updateScore(ind.indicator_id, 'to_be_score', v)}
                    levels={ind.levels}
                  />
                </div>
                <div className="mt-3">
                  <label className="label">หลักฐาน / บันทึกประกอบ</label>
                  <textarea
                    rows={2}
                    className="input resize-none"
                    value={s.evidence_note || ''}
                    onChange={(e) => updateScore(ind.indicator_id, 'evidence_note', e.target.value)}
                    placeholder="ระบุหลักฐานที่มี เช่น เอกสาร ระบบ รายงาน..."
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
