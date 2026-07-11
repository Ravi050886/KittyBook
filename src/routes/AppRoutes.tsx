import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { ProtectedLayout } from '../components/layout/ProtectedLayout';

// Pages imports
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';
import { DashboardPage } from '../pages/dashboard/DashboardPage';
import { GroupsListPage } from '../pages/groups/GroupsListPage';
import { GroupDetailsPage } from '../pages/groups/GroupDetailsPage';
import { GroupFormPage } from '../pages/groups/GroupFormPage';
import { MemberFormPage } from '../pages/members/MemberFormPage';
import { ProfilePage } from '../pages/dashboard/ProfilePage';
import { RecordAuctionPage } from '../pages/groups/RecordAuctionPage';
import { MemberPassbookPage } from '../pages/passbook/MemberPassbookPage';
import { MembersListPage } from '../pages/members/MembersListPage';


export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/m/:token" element={<MemberPassbookPage />} />

      {/* Protected Routes */}
      <Route element={<ProtectedRoute />}>
        <Route element={<ProtectedLayout />}>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/groups" element={<GroupsListPage />} />
          <Route path="/groups/new" element={<GroupFormPage />} />
          <Route path="/groups/:id" element={<GroupDetailsPage />} />
          <Route path="/groups/:id/edit" element={<GroupFormPage />} />
          <Route path="/groups/:id/members/new" element={<MemberFormPage />} />
          <Route path="/groups/:id/members/:memberId/edit" element={<MemberFormPage />} />
          <Route path="/groups/:id/cycles/:cycleNumber/auction" element={<RecordAuctionPage />} />
          <Route path="/members" element={<MembersListPage />} />
          <Route path="/profile" element={<ProfilePage />} />
        </Route>
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
};
