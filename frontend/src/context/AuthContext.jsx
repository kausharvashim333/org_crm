import { createContext, useContext, useState, useEffect } from 'react';
import { getMe } from '../api';
import { subscribeToPush, isPushSupported } from '../api/push';
import { UNITS, getUnitByPath, getUnitPortalContext, unitTokenKeys } from '../config/units';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

const getRoleKeysForPath = (path = window.location.pathname) => {
  const unitCtx = getUnitPortalContext(path);
  if (unitCtx) {
    return {
      ...unitTokenKeys(unitCtx.unit, unitCtx.mode),
      role: unitCtx.mode === 'admin' ? 'unit_admin' : 'student',
    };
  }
  if (path.startsWith('/admin')) {
    return { tokenKey: 'admin_token', userKey: 'admin_user', role: 'super_admin' };
  }
  if (path.startsWith('/partner')) {
    return { tokenKey: 'partner_token', userKey: 'partner_user', role: 'partner' };
  }
  if (path.startsWith('/student')) {
    return { tokenKey: 'student_token', userKey: 'student_user', role: 'student' };
  }
  if (path.startsWith('/counsellor')) {
    return { tokenKey: 'counsellor_token', userKey: 'counsellor_user', role: 'counsellor' };
  }
  if (path.startsWith('/lead-admin')) {
    // Super Admin navigating from /admin to /lead-admin only has admin_token in storage
    if (!localStorage.getItem('lead_admin_token') && localStorage.getItem('admin_token')) {
      return { tokenKey: 'admin_token', userKey: 'admin_user', role: 'super_admin' };
    }
    return { tokenKey: 'lead_admin_token', userKey: 'lead_admin_user', role: 'lead_admin' };
  }
  if (path.startsWith('/staff')) {
    if (!localStorage.getItem('staff_token')) {
      if (localStorage.getItem('lead_admin_token')) {
        return { tokenKey: 'lead_admin_token', userKey: 'lead_admin_user', role: 'lead_admin' };
      }
      if (localStorage.getItem('admin_token')) {
        return { tokenKey: 'admin_token', userKey: 'admin_user', role: 'super_admin' };
      }
    }
    return { tokenKey: 'staff_token', userKey: 'staff_user', role: 'staff' };
  }
  if (path.startsWith('/trainer')) {
    return { tokenKey: 'trainer_token', userKey: 'trainer_user', role: 'trainer' };
  }
  return { tokenKey: 'admin_token', userKey: 'admin_user', role: 'super_admin' };
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const path = window.location.pathname;
    const isProtectedRoute =
      !path.includes('/login') &&
      !path.includes('admin-login') &&
      !path.includes('student-login') &&
      (Boolean(getUnitPortalContext(path)) ||
        path.startsWith('/lead-admin') ||
        path.startsWith('/staff') ||
        path.startsWith('/admin') ||
        path.startsWith('/partner') ||
        path.startsWith('/student') ||
        path.startsWith('/counsellor') ||
        path.startsWith('/trainer'));

    // On public pages, don't attempt getMe() — the request interceptor won't attach
    // a token on public routes, so getMe() would return 401 and wrongly clear the token.
    if (!isProtectedRoute) {
      setLoading(false);
      return;
    }

    const { tokenKey, userKey } = getRoleKeysForPath();
    const token = localStorage.getItem(tokenKey);
    const cachedUserStr = localStorage.getItem(userKey);

    if (cachedUserStr) {
      try {
        setUser(JSON.parse(cachedUserStr));
      } catch (e) {}
    }

    if (token) {
      getMe()
        .then((res) => {
          setUser(res.data.user);
          localStorage.setItem(userKey, JSON.stringify(res.data.user));
          // Auto-subscribe to push notifications
          if (Notification.permission === 'granted') {
            isPushSupported().then(ok => { if (ok) subscribeToPush().catch(() => {}); });
          }
        })
        .catch((err) => {
          // Only clear token on 401 with actual token-invalid message.
          // Don't clear on "no token" 401s (token wasn't sent, not invalid)
          // or on network errors / 500s.
          if (err.response?.status === 401) {
            const msg = err.response?.data?.message || '';
            if (!msg.includes('no token')) {
              localStorage.removeItem(tokenKey);
              localStorage.removeItem(userKey);
              setUser(null);
            }
          }
        })
        .finally(() => setLoading(false));
    } else {
      setUser(null);
      setLoading(false);
    }
  }, []);

  const login = (userData) => {
    const role = userData.user?.role;
    let tokenKey = 'admin_token';
    let userKey = 'admin_user';

    if (role === 'unit_admin') {
      const unit = UNITS.find((u) => u.slug === userData.user?.unitScope) || getUnitByPath() || UNITS[0];
      ({ tokenKey, userKey } = unitTokenKeys(unit, 'admin'));
    } else if (role === 'partner') {
      tokenKey = 'partner_token';
      userKey = 'partner_user';
    } else if (role === 'student') {
      // Unit login pages store tokens per unit; the main student login keeps legacy Excel behaviour.
      const unit =
        getUnitByPath() ||
        (userData.user?.unitScope === 'excel-skill-development-center' ? UNITS[0] : null);
      if (unit) {
        ({ tokenKey, userKey } = unitTokenKeys(unit, 'student'));
      } else {
        tokenKey = 'student_token';
        userKey = 'student_user';
      }
    } else if (role === 'counsellor') {
      tokenKey = 'counsellor_token';
      userKey = 'counsellor_user';
    } else if (role === 'lead_admin') {
      tokenKey = 'lead_admin_token';
      userKey = 'lead_admin_user';
    } else if (role === 'staff') {
      tokenKey = 'staff_token';
      userKey = 'staff_user';
    } else if (role === 'trainer') {
      tokenKey = 'trainer_token';
      userKey = 'trainer_user';
    }

    localStorage.setItem(tokenKey, userData.token);
    localStorage.setItem(userKey, JSON.stringify(userData.user));
    setUser(userData.user);
    // Auto-subscribe to push notifications
    if (Notification.permission === 'granted') {
      isPushSupported().then(ok => { if (ok) subscribeToPush().catch(() => {}); });
    }
  };

  const logout = () => {
    const { tokenKey, userKey } = getRoleKeysForPath();
    localStorage.removeItem(tokenKey);
    localStorage.removeItem(userKey);
    setUser(null);
  };

  const value = { user, loading, login, logout, setUser };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
