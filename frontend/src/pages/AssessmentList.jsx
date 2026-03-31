import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { PlusCircle, ClipboardCheck, ChevronRight } from 'lucide-react';
import { useState } from 'react';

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

  if (isLoading) return <div className="p-8 text-gray-500">กำลังโหลด...</div>;

  return (
    <div className="p-8 max-w-4xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-800">การประเมิน</h1>
          {org && <p className="text-sm text-gray-500 mt-0.5">{org.name_th}</p>}
        </div>
        {org && (
          <button onClick={() => setShowNewForm(true)} className="btn-primary flex items-center gap-2">
            <PlusCircle size={16} /> สร้างการประเมินใหม่
          </button>
        )}
      </div>

      {!org && (
        <div className="card text-center py-10">
          <ClipboardCheck className="mx-auto text-gray-300 mb-3" size={40} />
          <p className="text-gray-500 mb-4">กรุณากรอกข้อมูลสถานประกอบการก่อนเริ่มประเมิน</p>
          <Link to="/organization" className="btn-primary inline-flex">
            กรอกข้อมูลสถานประกอบการ
          </Link>
        </div>
      )}

      {showNewForm && (
        <div className="card mb-6 border-blue-200 bg-blue-50">
          <h2 className="font-semibold text-blue-800 mb-4">สร้างการประเมินใหม่</h2>
          <div className="grid grid-cols-2 gap-4 mb-4">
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
        <div className="card text-center py-10">
          <ClipboardCheck className="mx-auto text-gray-300 mb-3" size={40} />
          <p className="text-gray-500">ยังไม่มีการประเมิน กดปุ่ม "สร้างการประเมินใหม่" เพื่อเริ่ม</p>
        </div>
      )}

      <div className="space-y-3">
        {assessments.map((a) => (
          <div key={a.assessment_id} className="card hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-gray-800">ปี พ.ศ. {a.assessment_year}</span>
                  <span className={a.status === 'completed' ? 'badge-completed' : 'badge-draft'}>
                    {a.status === 'completed' ? 'เสร็จสิ้น' : 'ร่าง'}
                  </span>
                </div>
                <p className="text-xs text-gray-500 mt-0.5">
                  วันที่ประเมิน: {new Date(a.assessment_date).toLocaleDateString('th-TH')}
                </p>
              </div>
              <div className="flex gap-2">
                <Link to={`/assessments/${a.assessment_id}/scores`} className="btn-secondary text-xs py-1.5 px-3">
                  แบบประเมิน
                </Link>
                <Link to={`/assessments/${a.assessment_id}/result`} className="btn-secondary text-xs py-1.5 px-3">
                  ผลประเมิน
                </Link>
                <Link to={`/assessments/${a.assessment_id}/priority`} className="btn-secondary text-xs py-1.5 px-3">
                  OFI
                </Link>
                <Link to={`/assessments/${a.assessment_id}/plans`} className="btn-secondary text-xs py-1.5 px-3 flex items-center gap-1">
                  แผนปรับปรุง <ChevronRight size={12} />
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
