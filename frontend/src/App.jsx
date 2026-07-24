import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

import RequireAuth from './components/RequireAuth';
import RequireAdmin from './components/RequireAdmin';
import Layout from './components/Layout';

import PublicCapture from './pages/PublicCapture';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import LeadsTable from './pages/LeadsTable';
import LeadDetail from './pages/LeadDetail';
import AdminUsers from './pages/AdminUsers';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="/capture" element={<PublicCapture />} />
      <Route path="/login" element={<Login />} />

      <Route element={<RequireAuth><Layout /></RequireAuth>}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/leads" element={<LeadsTable />} />
        <Route path="/leads/:id" element={<LeadDetail />} />

        <Route element={<RequireAdmin />}>
          <Route path="/admin/users" element={<AdminUsers />} />
        </Route>
      </Route>
    </Routes>
  );
}

export default App;
