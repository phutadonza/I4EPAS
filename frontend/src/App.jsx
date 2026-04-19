import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Register from './pages/Register';
import OrgProfile from './pages/OrgProfile';
import AssessmentList from './pages/AssessmentList';
import AssessmentForm from './pages/AssessmentForm';
import AssessmentResult from './pages/AssessmentResult';
import PriorityOFI from './pages/PriorityOFI';
import ImprovementPlan from './pages/ImprovementPlan';
import CompareYoY from './pages/CompareYoY';
import AdminDashboard from './pages/AdminDashboard';

function PrivateRoute({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" replace />;
}

function AdminRoute({ children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'admin') return <Navigate to="/" replace />;
  return children;
}

function PublicRoute({ children }) {
  const { user } = useAuth();
  return !user ? children : <Navigate to="/" replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
          <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />
          <Route element={<PrivateRoute><Layout /></PrivateRoute>}>
            <Route index element={<AssessmentList />} />
            <Route path="organization" element={<OrgProfile />} />
            <Route path="assessments/new" element={<AssessmentForm />} />
            <Route path="assessments/:id/scores" element={<AssessmentForm />} />
            <Route path="assessments/:id/result" element={<AssessmentResult />} />
            <Route path="assessments/:id/priority" element={<PriorityOFI />} />
            <Route path="assessments/:id/plans" element={<ImprovementPlan />} />
            <Route path="compare" element={<CompareYoY />} />
          </Route>
          <Route path="/admin" element={<AdminRoute><Layout /></AdminRoute>}>
            <Route index element={<AdminDashboard />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
