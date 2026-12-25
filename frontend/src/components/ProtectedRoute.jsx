import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const SuperAdminRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex items-center justify-center h-screen"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div></div>;
  if (!user || user.role !== 'super_admin') return <Navigate to="/admin/login" />;
  return children;
};

export const PartnerRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex items-center justify-center h-screen"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div></div>;
  if (!user || !['partner', 'super_admin'].includes(user.role)) return <Navigate to="/partner/login" />;
  return children;
};

export const CounsellorRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex items-center justify-center h-screen"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div></div>;
  if (!user || !['counsellor', 'super_admin', 'admin', 'staff'].includes(user.role)) return <Navigate to="/counsellor/login" />;
  return children;
};

export const TrainerRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex items-center justify-center h-screen"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div></div>;
  if (!user || !['trainer', 'super_admin', 'admin', 'staff'].includes(user.role)) return <Navigate to="/trainer/login" />;
  return children;
};

export const LeadAdminRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex items-center justify-center h-screen"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div></div>;
  if (!user || !['lead_admin', 'super_admin'].includes(user.role)) return <Navigate to="/lead-admin/login" />;
  return children;
};

export const StaffRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex items-center justify-center h-screen"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div></div>;
  if (!user || !['staff', 'lead_admin', 'super_admin'].includes(user.role)) return <Navigate to="/staff/login" />;
  return children;
};

export const ExcelAdminRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex items-center justify-center h-screen"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div></div>;
  if (!user || user.role !== 'unit_admin' || user.unitScope !== 'excel-skill-development-center') {
    return <Navigate to="/excel-skill/admin-login" />;
  }
  return children;
};

export const ExcelStudentRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex items-center justify-center h-screen"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div></div>;
  if (!user || user.role !== 'student') {
    return <Navigate to="/excel-skill/student-login" />;
  }
  return children;
};

export const PublicRoute = ({ children }) => {
  const { loading } = useAuth();
  if (loading) return <div className="flex items-center justify-center h-screen"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div></div>;
  return children;
};

