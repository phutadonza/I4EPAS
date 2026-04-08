import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import api from '../api/axios';
import { useForm } from 'react-hook-form';
import { useState } from 'react';
import { PlusCircle, Trash2, ChevronDown, ChevronUp, Edit2, Wrench, AlertCircle } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import EmptyState from '../components/ui/EmptyState';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import { useToast } from '../components/ui/Toast';
import { CardSkeleton } from '../components/ui/Skeleton';

function PlanForm({ assessmentId, indicators, plan, onClose }) {
  const qc = useQueryClient();
  const toast = useToast();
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
      toast(plan ? 'แก้ไขแผนสำเร็จ' : 'เพิ่มแผนสำเร็จ', 'success');
      onClose();
    },
    onError: (err) => {
      toast(err.response?.data?.error || 'เกิดข้อผิดพลาด', 'error');
    },
  });

  return (
    <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="card border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-50 mb-4 animate-slide-down">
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
                <input type="checkbox" className="rounded border-gray-300 text-blue-600 focus:ring-blue-500" {...register(item.field)} />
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
                <input type="checkbox" className="rounded border-gray-300 text-blue-600 focus:ring-blue-500" {...register(item.field)} />
                {item.label}
              </label>
            ))}
          </div>
          <input className="input mt-2 text-sm" placeholder="รายละเอียดอื่นๆ" {...register('need_other_detail')} />
        </div>
      </div>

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
  const toast = useToast();
  const [showForm, setShowForm] = useState(false);
  const [editPlan, setEditPlan] = useState(null);
  const [expanded, setExpanded] = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);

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
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['plans', id] });
      toast('ลบแผนสำเร็จ', 'success');
      setDeleteTarget(null);
    },
  });

  if (isLoading) {
    return (
      <div className="p-6 lg:p-8 max-w-4xl">
        <PageHeader title="แผนปรับปรุง / โครงการ" />
        <div className="space-y-3"><CardSkeleton count={3} /></div>
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 max-w-4xl">
      <PageHeader title="แผนปรับปรุง / โครงการ">
        <button onClick={() => { setShowForm(true); setEditPlan(null); }} className="btn-primary flex items-center gap-2">
          <PlusCircle size={16} /> <span className="hidden sm:inline">เพิ่มแผนใหม่</span>
        </button>
      </PageHeader>

      {(showForm && !editPlan) && (
        <PlanForm assessmentId={id} indicators={allIndicators} plan={null} onClose={() => setShowForm(false)} />
      )}
      {editPlan && (
        <PlanForm assessmentId={id} indicators={allIndicators} plan={editPlan} onClose={() => setEditPlan(null)} />
      )}

      {plans.length === 0 && !showForm && (
        <EmptyState
          icon={Wrench}
          title="ยังไม่มีแผนปรับปรุง"
          description={'กดปุ่ม "เพิ่มแผนใหม่" เพื่อเริ่ม'}
        />
      )}

      <div className="space-y-3">
        {plans.map((plan) => {
          const isOpen = expanded[plan.plan_id];
          return (
            <div key={plan.plan_id} className="card-hover border-l-4 border-l-blue-400">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="info">{plan.indicator?.indicator_code}</Badge>
                    <h3 className="font-semibold text-gray-800 text-sm">{plan.project_name}</h3>
                  </div>
                  {plan.project_code && (
                    <p className="text-xs text-gray-500 mt-1">รหัส: {plan.project_code}</p>
                  )}
                  {plan.start_date && (
                    <p className="text-xs text-gray-500">
                      ระยะเวลา: {new Date(plan.start_date).toLocaleDateString('th-TH')} — {plan.end_date ? new Date(plan.end_date).toLocaleDateString('th-TH') : 'ไม่ระบุ'}
                    </p>
                  )}
                </div>
                <div className="flex gap-1 ml-2">
                  <button onClick={() => setExpanded((p) => ({ ...p, [plan.plan_id]: !isOpen }))} className="btn-ghost p-1.5">
                    {isOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  </button>
                  <button onClick={() => setEditPlan(plan)} className="btn-ghost p-1.5 text-blue-500 hover:text-blue-700">
                    <Edit2 size={14} />
                  </button>
                  <button onClick={() => setDeleteTarget(plan)} className="btn-ghost p-1.5 text-red-500 hover:text-red-700">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              {isOpen && (
                <div className="mt-4 pt-4 border-t border-gray-100 space-y-3 text-sm text-gray-700 animate-fade-in">
                  {plan.objective && <div><span className="font-medium text-gray-500 text-xs uppercase">วัตถุประสงค์:</span><p>{plan.objective}</p></div>}
                  {plan.expected_outcome && <div><span className="font-medium text-gray-500 text-xs uppercase">ผลลัพธ์ที่คาดหวัง:</span><p>{plan.expected_outcome}</p></div>}
                  {plan.method && <div><span className="font-medium text-gray-500 text-xs uppercase">วิธีดำเนินการ:</span><p>{plan.method}</p></div>}
                  <div className="flex flex-wrap gap-2 mt-2">
                    {plan.improve_productivity && <Badge variant="purple">Productivity</Badge>}
                    {plan.improve_efficiency && <Badge variant="info">Efficiency</Badge>}
                    {plan.improve_safety && <Badge variant="completed">Safety</Badge>}
                    {plan.need_funding && <Badge variant="warning">ต้องการเงินทุน</Badge>}
                    {plan.need_consultant && <Badge variant="warning">ต้องการที่ปรึกษา</Badge>}
                    {plan.need_rd && <Badge variant="error">ต้องการ R&D</Badge>}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Delete Confirmation Modal */}
      <Modal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="ยืนยันการลบ"
        actions={
          <>
            <button onClick={() => setDeleteTarget(null)} className="btn-secondary">ยกเลิก</button>
            <button
              onClick={() => deleteMutation.mutate(deleteTarget.plan_id)}
              disabled={deleteMutation.isPending}
              className="btn-danger"
            >
              {deleteMutation.isPending ? 'กำลังลบ...' : 'ลบ'}
            </button>
          </>
        }
      >
        <div className="flex items-start gap-3">
          <AlertCircle className="text-red-500 mt-0.5" size={20} />
          <p>คุณต้องการลบแผน <strong>"{deleteTarget?.project_name}"</strong> ใช่หรือไม่? การดำเนินการนี้ไม่สามารถย้อนกลับได้</p>
        </div>
      </Modal>
    </div>
  );
}
