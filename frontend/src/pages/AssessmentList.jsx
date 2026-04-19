import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { PlusCircle, ClipboardCheck, ChevronRight, FileText, BarChart3, Target, Wrench, GitCompareArrows } from 'lucide-react';
import { useState } from 'react';
import PageHeader from '../components/ui/PageHeader';
import EmptyState from '../components/ui/EmptyState';
import Badge from '../components/ui/Badge';
import { CardSkeleton } from '../components/ui/Skeleton';

export default function AssessmentList() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [showNewForm, setShowNewForm] = useState(false);
  const [newYear, setNewYear] = useState(new Date().getFullYear() + 543);
  const [newDate, setNewDate] = useState(new Date().toISOString().split('T')[0]);

  const { data: assessments = [], isLoading } = useQuery({
    queryKey: ['assessments'],
    queryFn: () => api.get('/assessments').then((r) => r.data),
  });

  const { data: org } = useQuery({
    queryKey: ['org'],
    queryFn: () => api.get('/organizations/me').then((r) => r.data),
  });

  const createMutation = useMutation({
    mutationFn: (data) => api.post('/assessments', data).then((r) => r.data),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ['assessments'] });
      navigate(`/assessments/${data.assessment_id}/scores`);
    },
  });

  if (isLoading) {
    return (
      <div className="p-6 lg:p-8 max-w-4xl">
        <PageHeader title="การประเมิน" />
        <div className="space-y-3"><CardSkeleton count={3} /></div>
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 max-w-4xl">
      <PageHeader title="การประเมิน" subtitle={org?.name_th}>
        {assessments.filter((a) => a.status === 'completed').length >= 2 && (
          <Link to="/compare" className="btn-secondary flex items-center gap-2">
            <GitCompareArrows size={16} /> <span className="hidden sm:inline">เปรียบเทียบรายปี</span>
          </Link>
        )}
        {org && (
          <button onClick={() => setShowNewForm(true)} className="btn-primary flex items-center gap-2">
            <PlusCircle size={16} /> <span className="hidden sm:inline">สร้างการประเมินใหม่</span>
          </button>
        )}
      </PageHeader>

      {!org && (
        <EmptyState
          icon={ClipboardCheck}
          title="กรุณากรอกข้อมูลสถานประกอบการก่อนเริ่มประเมิน"
          action={
            <Link to="/organization" className="btn-primary inline-flex">
              กรอกข้อมูลสถานประกอบการ
            </Link>
          }
        />
      )}

      {showNewForm && (
        <div className="card mb-6 border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-50 animate-slide-down">
          <h2 className="font-semibold text-blue-800 mb-4">สร้างการประเมินใหม่</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="label">ปีที่ประเมิน (พ.ศ.)</label>
              <input type="number" className="input" value={newYear} onChange={(e) => setNewYear(e.target.value)} />
            </div>
            <div>
              <label className="label">วันที่ประเมิน</label>
              <input type="date" className="input" value={newDate} onChange={(e) => setNewDate(e.target.value)} />
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => createMutation.mutate({ assessment_year: newYear, assessment_date: newDate })}
              disabled={createMutation.isPending}
              className="btn-primary"
            >
              {createMutation.isPending ? 'กำลังสร้าง...' : 'เริ่มประเมิน'}
            </button>
            <button onClick={() => setShowNewForm(false)} className="btn-secondary">ยกเลิก</button>
          </div>
        </div>
      )}

      {org && assessments.length === 0 && !showNewForm && (
        <EmptyState
          icon={ClipboardCheck}
          title="ยังไม่มีการประเมิน"
          description={'กดปุ่ม "สร้างการประเมินใหม่" เพื่อเริ่ม'}
        />
      )}

      <div className="space-y-3">
        {assessments.map((a) => (
          <div
            key={a.assessment_id}
            className={`card-hover border-l-4 ${a.status === 'completed' ? 'border-l-green-400' : 'border-l-yellow-400'}`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-gray-800">ปี พ.ศ. {a.assessment_year}</span>
                  <Badge variant={a.status === 'completed' ? 'completed' : 'draft'}>
                    {a.status === 'completed' ? 'เสร็จสิ้น' : 'ร่าง'}
                  </Badge>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  วันที่ประเมิน: {new Date(a.assessment_date).toLocaleDateString('th-TH')}
                </p>
              </div>
              <div className="flex gap-2 flex-wrap">
                <Link to={`/assessments/${a.assessment_id}/scores`} className="btn-secondary text-xs py-1.5 px-3 flex items-center gap-1.5">
                  <FileText size={13} /> <span className="hidden sm:inline">แบบประเมิน</span>
                </Link>
                <Link to={`/assessments/${a.assessment_id}/result`} className="btn-secondary text-xs py-1.5 px-3 flex items-center gap-1.5">
                  <BarChart3 size={13} /> <span className="hidden sm:inline">ผลประเมิน</span>
                </Link>
                <Link to={`/assessments/${a.assessment_id}/priority`} className="btn-secondary text-xs py-1.5 px-3 flex items-center gap-1.5">
                  <Target size={13} /> <span className="hidden sm:inline">OFI</span>
                </Link>
                <Link to={`/assessments/${a.assessment_id}/plans`} className="btn-secondary text-xs py-1.5 px-3 flex items-center gap-1.5">
                  <Wrench size={13} /> <span className="hidden sm:inline">แผนปรับปรุง</span> <ChevronRight size={12} />
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
