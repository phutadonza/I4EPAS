import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import api from '../api/axios';
import { useState } from 'react';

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
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-lg w-full max-w-md p-8">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-blue-700">สมัครสมาชิก</h1>
          <p className="text-gray-500 text-sm mt-1">ID4MAS — ระบบประเมินอุตสาหกรรม 4.0</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">ชื่อ</label>
              <input className="input" {...register('first_name', { required: 'กรุณากรอกชื่อ' })} />
              {errors.first_name && <p className="text-red-500 text-xs mt-1">{errors.first_name.message}</p>}
            </div>
            <div>
              <label className="label">นามสกุล</label>
              <input className="input" {...register('last_name', { required: 'กรุณากรอกนามสกุล' })} />
              {errors.last_name && <p className="text-red-500 text-xs mt-1">{errors.last_name.message}</p>}
            </div>
          </div>
          <div>
            <label className="label">อีเมล</label>
            <input type="email" className="input" {...register('email', { required: 'กรุณากรอกอีเมล' })} />
            {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>}
          </div>
          <div>
            <label className="label">รหัสผ่าน (อย่างน้อย 8 ตัวอักษร)</label>
            <input type="password" className="input" {...register('password', { required: 'กรุณากรอกรหัสผ่าน', minLength: { value: 8, message: 'รหัสผ่านต้องมีอย่างน้อย 8 ตัว' } })} />
            {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>}
          </div>
          <div>
            <label className="label">ยืนยันรหัสผ่าน</label>
            <input type="password" className="input" {...register('confirm', { required: true, validate: (v) => v === watch('password') || 'รหัสผ่านไม่ตรงกัน' })} />
            {errors.confirm && <p className="text-red-500 text-xs mt-1">{errors.confirm.message}</p>}
          </div>

          {error && <p className="text-red-500 text-sm text-center">{error}</p>}

          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? 'กำลังสมัคร...' : 'สมัครสมาชิก'}
          </button>
        </form>

        <p className="text-center text-sm text-gray-500 mt-6">
          มีบัญชีแล้ว?{' '}
          <Link to="/login" className="text-blue-600 hover:underline font-medium">เข้าสู่ระบบ</Link>
        </p>
      </div>
    </div>
  );
}
