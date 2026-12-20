import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { AdminGuard } from './components/AdminGuard';
import { Home } from './pages/Home';
import { Reportar } from './pages/Reportar';
import { PoliticaDatos } from './pages/PoliticaDatos';
import { AdminLogin } from './pages/AdminLogin';
import { AdminReportes } from './pages/AdminReportes';
import { AdminReporteDetalle } from './pages/AdminReporteDetalle';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/reportar" element={<Reportar />} />
          <Route path="/politica-datos" element={<PoliticaDatos />} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin" element={<AdminGuard />}>
            <Route index element={<Navigate to="/admin/reportes" replace />} />
            <Route path="reportes" element={<AdminReportes />} />
            <Route path="reportes/:id" element={<AdminReporteDetalle />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
