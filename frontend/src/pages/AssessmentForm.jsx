import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useState, useEffect, useMemo } from 'react';
import { Save, ChevronDown, ChevronUp, Info, Loader2, CheckCircle2 } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import { useToast } from '../components/ui/Toast';
import { CardSkeleton } from '../components/ui/Skeleton';

const LEVEL_COLORS = ['', 'bg-red-100 text-red-700', 'bg-yellow-100 text-yellow-700', 'bg-blue-100 text-blue-700', 'bg-green-100 text-green-700'];

function LevelSelector({ value, onChange, levels, label }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <label className="label">{label}</label>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={`w-full input text-left flex items-center justify-between transition-all duration-200 ${value ? LEVEL_COLORS[value] : ''}`}
      >
        <span>{value ? `Level ${value} — ${levels.find((l) => l.level_number === value)?.name_en || ''}` : '-- เลือกระดับ --'}</span>
        {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </button>
      {open && (
        <div className="absolute z-10 left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-xl overflow-hidden animate-slide-up">
          {levels.map((lv) => (
            <button
              key={lv.level_number}
              type="button"
              className={`w-full text-left px-4 py-3 hover:brightness-95 border-b last:border-0 transition-all duration-150 ${LEVEL_COLORS[lv.level_number]}`}
              onClick={() => { onChange(lv.level_number); setOpen(false); }}
            >
              <div className="font-medium text-sm">Level {lv.level_number} — {lv.name_en}</div>
              <div className="text-xs opacity-70 mt-0.5">{lv.description_th}</div>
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
  const toast = useToast();
  const [scores, setScores] = useState({});
  const [activeCategory, setActiveCategory] = useState(0);

  const { data: categories = [], isLoading: catLoading } = useQuery({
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
      toast('บันทึกคะแนนสำเร็จ', 'success');
    },
    onError: () => toast('เกิดข้อผิดพลาดในการบันทึก', 'error'),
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

  // Progress tracking
  const progress = useMemo(() => {
    const totalIndicators = categories.reduce((sum, c) => sum + (c.indicators?.length || 0), 0);
    const filledCount = Object.values(scores).filter((s) => s.as_is_score && s.to_be_score).length;
    return { total: totalIndicators, filled: filledCount };
  }, [categories, scores]);

  const cat = categories[activeCategory];

  if (catLoading) {
    return (
      <div className="p-6 lg:p-8 max-w-5xl">
        <PageHeader title="แบบประเมิน ID4MAS" />
        <div className="space-y-4"><CardSkeleton count={3} /></div>
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 max-w-5xl">
      <PageHeader title="แบบประเมิน ID4MAS">
        <button onClick={handleSave} disabled={mutation.isPending} className="btn-primary flex items-center gap-2">
          {mutation.isPending ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
          {mutation.isPending ? 'กำลังบันทึก...' : 'บันทึก'}
        </button>
        <button onClick={() => navigate(`/assessments/${id}/result`)} className="btn-secondary">
          ดูผลการประเมิน →
        </button>
      </PageHeader>

      {/* Progress Bar */}
      <div className="card mb-6 py-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-gray-600 flex items-center gap-2">
            <CheckCircle2 size={16} className="text-blue-500" />
            ความคืบหน้าการกรอก
          </span>
          <span className="text-sm font-bold text-blue-600">
            {progress.filled} / {progress.total} ตัวชี้วัด
          </span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2.5">
          <div
            className="bg-gradient-to-r from-blue-500 to-blue-600 h-2.5 rounded-full transition-all duration-500 ease-out"
            style={{ width: progress.total > 0 ? `${(progress.filled / progress.total) * 100}%` : '0%' }}
          />
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex gap-1 mb-6 bg-gray-100 p-1 rounded-xl overflow-x-auto">
        {categories.map((c, i) => (
          <button
            key={c.category_id}
            onClick={() => setActiveCategory(i)}
            className={`flex-shrink-0 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
              activeCategory === i
                ? 'bg-white shadow-sm text-blue-700 scale-[1.02]'
                : 'text-gray-500 hover:text-gray-700 hover:bg-white/50'
            }`}
          >
            หมวด {c.category_number}: {c.name_th}
          </button>
        ))}
      </div>

      {cat && (
        <div className="space-y-4 animate-fade-in" key={cat.category_id}>
          {cat.description && <div className="text-sm text-gray-500 mb-4">{cat.description}</div>}
          {cat.indicators.map((ind) => {
            const s = scores[ind.indicator_id] || {};
            const isFilled = s.as_is_score && s.to_be_score;
            return (
              <div key={ind.indicator_id} className={`card transition-all duration-200 ${isFilled ? 'border-l-4 border-l-green-400' : ''}`}>
                <div className="flex items-start gap-3 mb-4">
                  <span className="text-xs font-bold text-white bg-gradient-to-r from-blue-600 to-blue-700 rounded-md px-2.5 py-1 mt-0.5 shrink-0 shadow-sm">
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
                  {isFilled && <CheckCircle2 size={16} className="text-green-500 ml-auto shrink-0" />}
                </div>

                {/* Levels Reference */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 mb-4">
                  {ind.levels.map((lv) => (
                    <div key={lv.level_number} className={`rounded-lg p-2.5 text-xs ${LEVEL_COLORS[lv.level_number]}`}>
                      <div className="font-semibold mb-0.5">Level {lv.level_number}: {lv.name_en}</div>
                      <div className="text-xs opacity-80 leading-relaxed">{lv.description_th}</div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
