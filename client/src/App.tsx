import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Layout from './components/Layout';
import { AuthProvider, useAuth } from './context/AuthContext';
import { QueryClientProvider } from '@tanstack/react-query';
import queryClient from './api/queryClient';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import ProductDetail from './pages/ProductDetail';
import FeatureDetail from './pages/FeatureDetail';
import Tasks from './pages/Tasks';
import DemoReview from './pages/DemoReview';
import Users from './pages/Users';
import Doubts from './pages/Doubts';
import GithubLinks from './pages/GithubLinks';
import GithubLinkDetail from './pages/GithubLinkDetail';
import TaskAssign from './pages/TaskAssign';
import Reports from './pages/Reports';
import Ports from './pages/Ports';
import TeamBoard from './pages/TeamBoard';

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, isLoading } = useAuth();
  if (isLoading) return <div>Loading...</div>;
  if (!user) return <Navigate to="/login" />;
  return <>{children}</>;
};



const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route index element={<Dashboard />} />
        <Route path="products" element={<Products />} />
        <Route path="products/:id" element={<ProductDetail />} />
        <Route path="features/:id" element={<FeatureDetail />} />
        <Route path="tasks" element={<Tasks />} />
        <Route path="demo-reviews" element={<DemoReview />} />
        <Route path="users" element={<Users />} />
        <Route path="doubts" element={<Doubts />} />
        <Route path="github-links" element={<GithubLinks />} />
        <Route path="github-links/:id" element={<GithubLinkDetail />} />
        <Route path="task-assign" element={<TaskAssign />} />
        <Route path="reports" element={<Reports />} />
        <Route path="ports" element={<Ports />} />
        <Route path="team-board" element={<TeamBoard />} />
      </Route>

    </Routes>
  );
}

function App() {
  return (
    <Router>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </QueryClientProvider>
    </Router>
  );
}

export default App;
