import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { resolveLegacyDestination } from '../../config/legacy-routes';

export function CanonicalRoutes() {
  const { pathname, search, hash } = useLocation();
  const destination = resolveLegacyDestination(pathname, search, hash);
  return destination ? <Navigate replace to={destination} /> : <Outlet />;
}