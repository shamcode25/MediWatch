import { createBrowserRouter } from 'react-router-dom';
import App from './App';
import { DashboardPage } from './modules/dashboard/DashboardPage';
import { MonitorPage } from './modules/monitor/MonitorPage';
import { AlertsPage } from './modules/alerts/AlertsPage';
import { AlertDetailPage } from './modules/alerts/AlertDetailPage';
import { PatientsPage } from './modules/patients/PatientsPage';
import { PatientDetailPage } from './modules/patients/PatientDetailPage';
import { WardsPage } from './modules/wards/WardsPage';
import { AnalyticsPage } from './modules/analytics/AnalyticsPage';
import { SettingsPage } from './modules/settings/SettingsPage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'monitor', element: <MonitorPage /> },
      { path: 'alerts', element: <AlertsPage /> },
      { path: 'alerts/:alertId', element: <AlertDetailPage /> },
      { path: 'patients', element: <PatientsPage /> },
      { path: 'patients/:patientId', element: <PatientDetailPage /> },
      { path: 'wards', element: <WardsPage /> },
      { path: 'analytics', element: <AnalyticsPage /> },
      { path: 'settings', element: <SettingsPage /> },
    ],
  },
]);
