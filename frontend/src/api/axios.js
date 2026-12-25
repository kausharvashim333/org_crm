import axios from 'axios';

let isRedirecting = false;

const API = axios.create({
  baseURL: '/api',
  headers: {
    'Cache-Control': 'no-cache, no-store, must-revalidate',
    'Pragma': 'no-cache',
    'Expires': '0',
  },
});

API.interceptors.request.use((config) => {
  const path = window.location.pathname;
  let token = null;

  if (path.startsWith('/excel-skill/admin') && !path.includes('login')) {
    token = localStorage.getItem('excel_admin_token');
  } else if (path.startsWith('/excel-skill/student') && !path.includes('login')) {
    token = localStorage.getItem('excel_student_token');
  } else if (path.startsWith('/admin') && !path.includes('/login')) {
    token = localStorage.getItem('admin_token');
  } else if (path.startsWith('/partner') && !path.includes('/login')) {
    token = localStorage.getItem('partner_token');
  } else if (path.startsWith('/student') && !path.includes('/login')) {
    token = localStorage.getItem('student_token') || localStorage.getItem('excel_student_token');
  } else if (path.startsWith('/counsellor') && !path.includes('/login')) {
    token = localStorage.getItem('counsellor_token');
  } else if (path.startsWith('/lead-admin') && !path.includes('/login')) {
    token = localStorage.getItem('lead_admin_token') || localStorage.getItem('admin_token');
  } else if (path.startsWith('/staff') && !path.includes('/login')) {
    token = localStorage.getItem('staff_token') || localStorage.getItem('lead_admin_token') || localStorage.getItem('admin_token');
  } else if (path.startsWith('/trainer') && !path.includes('/login')) {
    token = localStorage.getItem('trainer_token');
  } else {
    // On public and login routes, do not send stale portal tokens
    token = null;
  }

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !isRedirecting) {
      const msg = error.response?.data?.message || '';
      const isTokenInvalid = msg.includes('token') || msg.includes('no token') || msg.includes('authorized');
      const isUserGone = msg.includes('User not found') || msg.includes('deactivated');
      
      // Skip redirect for /auth/me requests — AuthContext handles those
      const isGetMe = error.config?.url?.includes('/auth/me');
      
      if ((isTokenInvalid || isUserGone) && !isGetMe) {
        const path = window.location.pathname;
        if (path.startsWith('/excel-skill/admin') && !path.includes('login')) {
          isRedirecting = true;
          localStorage.removeItem('excel_admin_token');
          localStorage.removeItem('excel_admin_user');
          window.location.href = '/excel-skill/admin-login';
        } else if (path.startsWith('/excel-skill/student') && !path.includes('login')) {
          isRedirecting = true;
          localStorage.removeItem('excel_student_token');
          localStorage.removeItem('excel_student_user');
          window.location.href = '/excel-skill/student-login';
        } else if (path.startsWith('/admin') && !path.includes('/login')) {
          isRedirecting = true;
          localStorage.removeItem('admin_token');
          localStorage.removeItem('admin_user');
          window.location.href = '/admin/login';
        } else if (path.startsWith('/partner') && !path.includes('/login')) {
          isRedirecting = true;
          localStorage.removeItem('partner_token');
          localStorage.removeItem('partner_user');
          window.location.href = '/partner/login';
        } else if (path.startsWith('/student') && !path.includes('/login')) {
          isRedirecting = true;
          localStorage.removeItem('student_token');
          localStorage.removeItem('student_user');
          window.location.href = '/student/login';
        } else if (path.startsWith('/counsellor') && !path.includes('/login')) {
          isRedirecting = true;
          localStorage.removeItem('counsellor_token');
          localStorage.removeItem('counsellor_user');
          window.location.href = '/counsellor/login';
        } else if (path.startsWith('/lead-admin') && !path.includes('/login')) {
          isRedirecting = true;
          localStorage.removeItem('lead_admin_token');
          localStorage.removeItem('lead_admin_user');
          window.location.href = '/lead-admin/login';
        } else if (path.startsWith('/staff') && !path.includes('/login')) {
          isRedirecting = true;
          localStorage.removeItem('staff_token');
          localStorage.removeItem('staff_user');
          window.location.href = '/staff/login';
        } else if (path.startsWith('/trainer') && !path.includes('/login')) {
          isRedirecting = true;
          localStorage.removeItem('trainer_token');
          localStorage.removeItem('trainer_user');
          window.location.href = '/trainer/login';
        }
      }
    }
    return Promise.reject(error);
  }
);

export default API;
