import { useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { fetchCurrentUser } from './features/auth/authSlice';
import {
  ProtectedRoute,
  PublicOnlyRoute,
  RoleRoute,
} from './components/auth/ProtectedRoute';
import AppLayout from './components/layout/AppLayout';
import ToastContainer from './components/common/ToastContainer';

import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import ProjectsListPage from './pages/ProjectsListPage';
import ProjectFormPage from './pages/ProjectFormPage';
import ProjectDetailsPage from './pages/ProjectDetailsPage';
import TasksListPage from './pages/TasksListPage';
import TaskFormPage from './pages/TaskFormPage';
import TaskDetailsPage from './pages/TaskDetailsPage';
import MyTasksPage from './pages/MyTasksPage';
import TeamManagementPage from './pages/TeamManagementPage';
import ProfilePage from './pages/ProfilePage';
import NotFoundPage from './pages/NotFoundPage';

export default function App() {
  const dispatch = useDispatch();
  const theme = useSelector((state) => state.ui.theme);

  useEffect(() => {
    dispatch(fetchCurrentUser());
  }, [dispatch]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  return (
    <>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />

        {/* Public Auth Routes */}
        <Route element={<PublicOnlyRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>

        {/* Protected Application Routes */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />

            <Route path="/projects" element={<ProjectsListPage />} />
            <Route element={<RoleRoute allowedRoles={['Admin', 'Manager']} />}>
              <Route path="/projects/new" element={<ProjectFormPage />} />
              <Route path="/projects/:id/edit" element={<ProjectFormPage />} />
            </Route>
            <Route path="/projects/:id" element={<ProjectDetailsPage />} />

            <Route path="/tasks" element={<TasksListPage />} />
            <Route path="/tasks/new" element={<TaskFormPage />} />
            <Route path="/tasks/:id/edit" element={<TaskFormPage />} />
            <Route path="/tasks/:id" element={<TaskDetailsPage />} />
            <Route path="/my-tasks" element={<MyTasksPage />} />

            <Route element={<RoleRoute allowedRoles={['Admin', 'Manager']} />}>
              <Route path="/team" element={<TeamManagementPage />} />
            </Route>

            <Route path="/profile" element={<ProfilePage />} />
          </Route>
        </Route>

        {/* 404 Fallback */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>

      <ToastContainer />
    </>
  );
}