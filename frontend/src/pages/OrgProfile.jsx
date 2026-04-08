import { useForm } from 'react-hook-form';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../api/axios';
import { useEffect } from 'react';
import { Save, Loader2 } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import { useToast } from '../components/ui/Toast';
import { CardSkeleton } from '../components/ui/Skeleton';

export default function OrgProfile() {
  const qc = useQueryClient();
  const toast = useToast();

  const { data: org, isLoading } = useQuery({
    queryKey: ['org'],
    queryFn: () => api.get('/organizations/me').then((r) => r.data),
  });

  const { register, handleSubmit, reset, watch, formState: { errors } } = useForm();
  const sameAsOffice = watch('same_as_office');

  useEffect(() => {
    if (org) reset({ ...org, same_as_office: org.same_as_office ?? true });
    else reset({ same_as_office: true });
  }, [org, reset]);

  const mutation = useMutation({
    mutationFn: (data) => {
      const cleanData = Object.fromEntries(
        Object.entries(data).map(([k, v]) => {
          if (v === '') return [k, null];
          if (k === 'employee_count' || k === 'machine_power_hp') return [k, Number(v)];
          return [k, v];
        })
      );
      return org
        ? api.put(`/organizations/${org.org_id}`, cleanData).then((r) => r.data)
        : api.post('/organizations', cleanData).then((r) => r.data);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['org'] });
      toast('บันทึกข้อมูลสำเร็จ', 'success');
    },
    onError: (err) => {
      toast(err.response?.data?.error || 'เกิดข้อผิดพลาด', 'error');
    },
  });

  if (isLoading) {
    return (
      <div className="p-6 lg:p-8 max-w-4xl">
        <PageHeader title="ข้อมูลสถานประกอบการ" />
        <div className="space-y-6"><CardSkeleton count={4} /></div>
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 max-w-4xl">
      <PageHeader title="ข้อมูลสถานประกอบการ" />

      <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="space-y-6">
        {/* ชื่อสถานประกอบการ */}
        <div className="card border-t-4 border-t-blue-500">
          <h2 className="font-semibold text-gray-700 mb-4">ชื่อสถานประกอบการ</h2>
          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="label">ชื่อบริษัท (ภาษาไทย) *</label>
              <input className="input" {...register('name_th', { required: 'กรุณากรอกชื่อบริษัท' })} />
              {errors.name_th && <p className="text-red-500 text-xs mt-1">{errors.name_th.message}</p>}
            </div>
            <div>
              <label className="label">ชื่อบริษัท (ภาษาอังกฤษ)</label>
              <input className="input" {...register('name_en')} />
            </div>
          </div>
        </div>

        {/* สถานที่ตั้งสำนักงาน */}
        <div className="card border-t-4 border-t-indigo-500">
          <h2 className="font-semibold text-gray-700 mb-4">สถานที่ตั้งสำนักงาน</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="label">ที่อยู่</label>
              <input className="input" {...register('office_address')} />
            </div>
            <div>
              <label className="label">แขวง/ตำบล</label>
              <input className="input" {...register('office_subdistrict')} />
            </div>
            <div>
              <label className="label">อำเภอ/เขต</label>
              <input className="input" {...register('office_district')} />
            </div>
            <div>
              <label className="label">จังหวัด</label>
              <input className="input" {...register('office_province')} />
            </div>
            <div>
              <label className="label">รหัสไปรษณีย์</label>
              <input className="input" {...register('office_postal')} />
            </div>
            <div>
              <label className="label">โทรศัพท์</label>
              <input className="input" {...register('office_phone')} />
            </div>
            <div>
              <label className="label">โทรสาร</label>
              <input className="input" {...register('office_fax')} />
            </div>
            <div>
              <label className="label">อีเมล</label>
              <input type="email" className="input" {...register('office_email')} />
            </div>
            <div>
              <label className="label">เว็บไซต์</label>
              <input className="input" {...register('office_website')} />
            </div>
          </div>
        </div>

        {/* สถานที่ตั้งโรงงาน */}
        <div className="card border-t-4 border-t-purple-500">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-700">สถานที่ตั้งโรงงาน</h2>
            <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
              <input type="checkbox" {...register('same_as_office')} className="rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
              ที่อยู่เดียวกับสำนักงาน
            </label>
          </div>
          {!sameAsOffice && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-fade-in">
              <div className="md:col-span-2">
                <label className="label">ที่อยู่โรงงาน</label>
                <input className="input" {...register('factory_address')} />
              </div>
              <div>
                <label className="label">แขวง/ตำบล</label>
                <input className="input" {...register('factory_subdistrict')} />
              </div>
              <div>
                <label className="label">อำเภอ/เขต</label>
                <input className="input" {...register('factory_district')} />
              </div>
              <div>
                <label className="label">จังหวัด</label>
                <input className="input" {...register('factory_province')} />
              </div>
              <div>
                <label className="label">รหัสไปรษณีย์</label>
                <input className="input" {...register('factory_postal')} />
              </div>
              <div>
                <label className="label">โทรศัพท์โรงงาน</label>
                <input className="input" {...register('factory_phone')} />
              </div>
            </div>
          )}
        </div>

        {/* ลักษณะกิจการ */}
        <div className="card border-t-4 border-t-green-500">
          <h2 className="font-semibold text-gray-700 mb-4">ลักษณะกิจการ</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="label">เลขทะเบียนโรงงาน (14 หลัก)</label>
              <input className="input" {...register('factory_reg_no')} maxLength={14} />
            </div>
            <div>
              <label className="label">เลขที่ใบอนุญาต</label>
              <input className="input" {...register('license_no')} />
            </div>
            <div>
              <label className="label">รหัส ISIC</label>
              <input className="input" {...register('isic_code')} maxLength={4} />
            </div>
            <div>
              <label className="label">รหัส TSIC</label>
              <input className="input" {...register('tsic_code')} maxLength={5} />
            </div>
            <div className="md:col-span-2">
              <label className="label">ประกอบกิจการ</label>
              <input className="input" {...register('business_activity')} />
            </div>
            <div>
              <label className="label">โรงงานจำพวกที่</label>
              <select className="input" {...register('factory_class')}>
                <option value="">-- เลือก --</option>
                <option value="CLASS_1">จำพวกที่ 1</option>
                <option value="CLASS_2">จำพวกที่ 2</option>
                <option value="CLASS_3">จำพวกที่ 3</option>
              </select>
            </div>
            <div>
              <label className="label">ขนาดธุรกิจ</label>
              <select className="input" {...register('business_size')}>
                <option value="">-- เลือก --</option>
                <option value="micro">รายย่อย (Micro)</option>
                <option value="small">ย่อม (Small)</option>
                <option value="medium">กลาง (Medium)</option>
                <option value="large">ใหญ่ (Large)</option>
              </select>
            </div>
            <div>
              <label className="label">กำลังเครื่องจักร (แรงม้า)</label>
              <input type="number" step="0.01" className="input" {...register('machine_power_hp')} />
            </div>
            <div>
              <label className="label">จำนวนพนักงาน (คน)</label>
              <input type="number" className="input" {...register('employee_count')} />
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={mutation.isPending} className="btn-primary flex items-center gap-2">
            {mutation.isPending ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                กำลังบันทึก...
              </>
            ) : (
              <>
                <Save size={16} />
                บันทึกข้อมูล
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
