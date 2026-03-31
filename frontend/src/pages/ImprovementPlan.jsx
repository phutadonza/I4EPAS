import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import api from '../api/axios';
import { useForm } from 'react-hook-form';
import { useState } from 'react';
import { PlusCircle, Trash2, ChevronDown, ChevronUp, Edit2 } from 'lucide-react';

function PlanForm({ assessmentId, indicators, plan, onClose }) {
  const qc = useQueryClient();
  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: plan || { improve_productivity: false, improve_efficiency: false, improve_safety: false, other_type: false, need_funding: false, need_consultant: false, need_rd: false, need_other: false },
  });

  const mutation = useMutation({
    mutationFn: (data) => {
      const cleanData = Object.fromEntries(
        Object.entries(data).map(([k, v]) => [k, v === '' ? null : v])
      );
      return plan
        ? api.put(`/assessments/${assessmentId}/plans/${plan.plan_id}`, cleanData)
        : api.post(`/assessments/${assessmentId}/plans`, cleanData);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['plans', assessmentId] });
      onClose();
    },
  });

  return (
    <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="card border-blue-200 bg-blue-50 mb-4">
      <h3 className="font-semibold text-blue-800 mb-4">{plan ? 'แก้ไขแผนปรับปรุง' : 'เพิ่มแผนปรับปรุงใหม่'}</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="md:col-span-2">
          <label className="label">ชื่อโครงการ *</label>
          <input className="input" {...register('project_name', { required: 'กรุณากรอกชื่อโครงการ' })} />
          {errors.project_name && <p className="text-red-500 text-xs mt-1">{errors.project_name.message}</p>}
        </div>
        <div>
          <label className="label">รหัสโครงการ</label>
          <input className="input" {...register('project_code')} />
        </div>
        <div>
          <label className="label">ตัวชี้วัดที่ปรับปรุง *</label>
          <select className="input" {...register('indicator_id', { required: true, valueAsNumber: true })}>
            <option value="">-- เลือก --</option>
            {indicators.map((ind) => (
              <option key={ind.indicator_id} value={ind.indicator_id}>
                {ind.indicator_code} — {ind.name_th}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2">
          <label className="label">วัตถุประสงค์</label>
          <textarea rows={2} className="input resize-none" {...register('objective')} />
        </div>
        <div className="md:col-span-2">
          <label className="label">ผลลัพธ์ที่คาดหวัง</label>
          <textarea rows={2} className="input resize-none" {...register('expected_outcome')} />
        </div>
        <div className="md:col-span-2">
          <label className="label">วิธีดำเนินการ</label>
          <textarea rows={2} className="input resize-none" {...register('method')} />
        </div>
        <div>
          <label className="label">วันที่เริ่ม</label>
          <input type="date" className="input" {...register('start_date')} />
        </div>
        <div>
          <label className="label">วันที่สิ้นสุด</label>
          <input type="date" className="input" {...register('end_date')} />
        </div>

        {/* ลักษณะโครงการ */}
        <div className="md:col-span-2">
          <p className="label mb-2">ลักษณะโครงการ</p>
          <div className="space-y-2">
            {[
              { field: 'improve_productivity', detail: 'productivity_detail', label: 'เพิ่มผลิตภาพ (Productivity)' },
              { field: 'improve_efficiency', detail: 'efficiency_detail', label: 'เพิ่มประสิทธิภาพ (Efficiency)' },
              { field: 'improve_safety', detail: 'safety_detail', label: 'เพิ่มความปลอดภัย (Safety)' },
              { field: 'other_type', detail: 'other_type_detail', label: 'อื่นๆ' },
            ].map((item) => (
              <div key={item.field} className="flex items-center gap-2">
                <input type="checkbox" {...register(item.field)} />
                <span className="text-sm text-gray-700 w-52">{item.label}</span>
                <input className="input flex-1 text-sm py-1" placeholder="รายละเอียด" {...register(item.detail)} />
              </div>
            ))}
          </div>
        </div>

        {/* ความต้องการภาครัฐ */}
        <div className="md:col-span-2">
          <p className="label mb-2">ความต้องการช่วยเหลือจากภาครัฐ</p>
          <div className="flex flex-wrap gap-4">
            {[
              { field: 'need_funding', label: 'เงินทุน' },
              { field: 'need_consultant', label: 'ที่ปรึกษา' },
              { field: 'need_rd', label: 'วิจัยและพัฒนา' },
              { field: 'need_other', label: 'อื่นๆ' },
            ].map((item) => (
              <label key={item.field} className="flex items-center gap-1.5 text-sm text-gray-700 cursor-pointer">
                <input type="checkbox" {...register(item.field)} />
                {item.label}
              </label>
            ))}
          </div>
          <input className="input mt-2 text-sm" placeholder="รายละเอียดอื่นๆ" {...register('need_other_detail')} />
        </div>
      </div>

      {mutation.isError && (
        <p className="text-red-500 text-sm mt-3">{mutation.error?.response?.data?.error || 'เกิดข้อผิดพลาด'}</p>
      )}

      <div className="flex gap-2 mt-4">
        <button type="submit" disabled={mutation.isPending} className="btn-primary">
          {mutation.isPending ? 'กำลังบันทึก...' : 'บันทึก'}
        </button>
        <button type="button" onClick={onClose} className="btn-secondary">ยกเลิก</button>
      </div>
    </form>
  );
}

export default function ImprovementPlan() {
  const { id } = useParams();
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editPlan, setEditPlan] = useState(null);
  const [expanded, setExpanded] = useState({});

  const { data: plans = [], isLoading } = useQuery({
    queryKey: ['plans', id],
    queryFn: () => api.get(`/assessments/${id}/plans`).then((r) => r.data),
  });

  const { data: categories = [] } = useQuery({
    queryKey: ['master'],
    queryFn: () => api.get('/master/categories').then((r) => r.data),
  });

  const allIndicators = categories.flatMap((c) => c.indicators || []);

  const deleteMutation = useMutation({
    mutationFn: (planId) => api.delete(`/assessments/${id}/plans/${planId}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['plans', id] }),
  });

  if (isLoading) return <div className="p-8 text-gray-500">กำลังโหลด...</div>;

  return (
    <div className="p-8 max-w-4xl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-gray-800">แผนปรับปรุง / โครงการ</h1>
        <button onClick={() => { setShowForm(true); setEditPlan(null); }} className="btn-primary flex items-center gap-2">
          <PlusCircle size={16} /> เพิ่มแผนใหม่
        </button>
      </div>

      {(showForm && !editPlan) && (
        <PlanForm assessmentId={id} indicators={allIndicators} plan={null} onClose={() => setShowForm(false)} />
      )}
      {editPlan && (
        <PlanForm assessmentId={id} indicators={allIndicators} plan={editPlan} onClose={() => setEditPlan(null)} />
      )}

      {plans.length === 0 && !showForm && (
        <div className="card text-center py-10 text-gray-500">
          ยังไม่มีแผนปรับปรุง กดปุ่ม "เพิ่มแผนใหม่" เพื่อเริ่ม
        </div>
      )}

      <div className="space-y-3">
        {plans.map((plan) => {
          const isOpen = expanded[plan.plan_id];
          return (
            <div key={plan.plan_id} className="card">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded font-medium">
                      {plan.indicator?.indicator_code}
                    </span>
                    <h3 className="font-semibold text-gray-800 text-sm">{plan.project_name}</h3>
                  </div>
                  {plan.project_code && (
                    <p className="text-xs text-gray-500 mt-0.5">รหัส: {plan.project_code}</p>
                  )}
                  {plan.start_date && (
                    <p className="text-xs text-gray-500">
                      ระยะเวลา: {new Date(plan.start_date).toLocaleDateString('th-TH')} — {plan.end_date ? new Date(plan.end_date).toLocaleDateString('th-TH') : 'ไม่ระบุ'}
                    </p>
                  )}
                </div>
                <div className="flex gap-1 ml-2">
                  <button onClick={() => setExpanded((p) => ({ ...p, [plan.plan_id]: !isOpen }))} className="p-1.5 text-gray-500 hover:bg-gray-100 rounded">
                    {isOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  </button>
                  <button onClick={() => setEditPlan(plan)} className="p-1.5 text-blue-500 hover:bg-blue-50 rounded">
                    <Edit2 size={14} />
                  </button>
                  <button onClick={() => { if (confirm('ลบแผนนี้?')) deleteMutation.mutate(plan.plan_id); }} className="p-1.5 text-red-500 hover:bg-red-50 rounded">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              {isOpen && (
                <div className="mt-4 pt-4 border-t border-gray-100 space-y-2 text-sm text-gray-700">
                  {plan.objective && <div><span className="font-medium text-gray-500 text-xs uppercase">วัตถุประสงค์:</span><p>{plan.objective}</p></div>}
                  {plan.expected_outcome && <div><span className="font-medium text-gray-500 text-xs uppercase">ผลลัพธ์ที่คาดหวัง:</span><p>{plan.expected_outcome}</p></div>}
                  {plan.method && <div><span className="font-medium text-gray-500 text-xs uppercase">วิธีดำเนินการ:</span><p>{plan.method}</p></div>}
                  <div className="flex flex-wrap gap-2 mt-2">
                    {plan.improve_productivity && <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded">Productivity</span>}
                    {plan.improve_efficiency && <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded">Efficiency</span>}
                    {plan.improve_safety && <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded">Safety</span>}
                    {plan.need_funding && <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded">ต้องการเงินทุน</span>}
                    {plan.need_consultant && <span className="text-xs bg-orange-100 text-orange-700 px-2 py-0.5 rounded">ต้องการที่ปรึกษา</span>}
                    {plan.need_rd && <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded">ต้องการ R&D</span>}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
