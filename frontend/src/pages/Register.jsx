import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import api from '../api/axios';
import { useState } from 'react';
import { AlertCircle, Loader2, Factory } from 'lucide-react';

export default function Register() {
  const { register, handleSubmit, watch, formState: { errors } } = useForm();
  const { login } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(data) {
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/register', {
        first_name: data.first_name,
        last_name: data.last_name,
        email: data.email,
        password: data.password,
      });
      login(res.data.token, res.data.user);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'เกิดข้อผิดพลาด');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-900 flex items-center justify-center p-4">
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-white/5 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl" />
      </div>

      <div className="relative animate-fade-in w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-white/10 backdrop-blur-sm rounded-2xl mb-4 border border-white/20">
            <Factory className="text-white" size={32} />
          </div>
          <h1 className="text-3xl font-bold text-white">ID4MAS</h1>
          <p className="text-blue-200 text-sm mt-1">ระบบประเมินสถานประกอบการเข้าสู่อุตสาหกรรม 4.0</p>
        </div>

        {/* Card */}
        <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-2xl p-8">
          <h2 className="text-xl font-bold text-gray-800 mb-1">สมัครสมาชิก</h2>
          <p className="text-gray-500 text-sm mb-6">สร้างบัญชีเพื่อเริ่มต้นใช้งาน</p>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">ชื่อ</label>
                <input className="input" placeholder="ชื่อ" {...register('first_name', { required: 'กรุณากรอกชื่อ' })} />
                {errors.first_name && <p className="text-red-500 text-xs mt-1">{errors.first_name.message}</p>}
              </div>
              <div>
                <label className="label">นามสกุล</label>
                <input className="input" placeholder="นามสกุล" {...register('last_name', { required: 'กรุณากรอกนามสกุล' })} />
                {errors.last_name && <p className="text-red-500 text-xs mt-1">{errors.last_name.message}</p>}
              </div>
            </div>
            <div>
              <label className="label">อีเมล</label>
              <input type="email" className="input" placeholder="your@email.com" {...register('email', { required: 'กรุณากรอกอีเมล' })} />
              {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>}
            </div>
            <div>
              <label className="label">รหัสผ่าน (อย่างน้อย 8 ตัวอักษร)</label>
              <input type="password" className="input" placeholder="••••••••" {...register('password', { required: 'กรุณากรอกรหัสผ่าน', minLength: { value: 8, message: 'รหัสผ่านต้องมีอย่างน้อย 8 ตัว' } })} />
              {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>}
            </div>
            <div>
              <label className="label">ยืนยันรหัสผ่าน</label>
              <input type="password" className="input" placeholder="••••••••" {...register('confirm', { required: true, validate: (v) => v === watch('password') || 'รหัสผ่านไม่ตรงกัน' })} />
              {errors.confirm && <p className="text-red-500 text-xs mt-1">{errors.confirm.message}</p>}
            </div>

            {error && (
              <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
                <AlertCircle size={16} />
                {error}
              </div>
            )}

            <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2">
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  กำลังสมัคร...
                </>
              ) : (
                'สมัครสมาชิก'
              )}
            </button>
          </form>

          <p className="text-center text-sm text-gray-500 mt-6">
            มีบัญชีแล้ว?{' '}
            <Link to="/login" className="text-blue-600 hover:text-blue-700 hover:underline font-medium transition-colors">เข้าสู่ระบบ</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
