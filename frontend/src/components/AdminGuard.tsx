import { useEffect } from 'react';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { getAdminToken, onAdminUnauthorized } from '../lib/adminAuth';

export function AdminGuard() {
  const location = useLocation();
  const navigate = useNavigate();
  const token = getAdminToken();

  useEffect(() => {
    const unsubscribe = onAdminUnauthorized(() => {
      navigate('/admin/login', {
        replace: true,
        state: {
          from: `${location.pathname}${location.search}`,
          expired: true,
        },
      });
    });
    return unsubscribe;
  }, [location.pathname, location.search, navigate]);

  if (!token) {
    return (
      <Navigate
        to="/admin/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  return <Outlet />;
}

