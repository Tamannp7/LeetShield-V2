import { DEMO } from './services/demo';
import React from 'react';
import { BrowserRouter, HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { Layout } from './components/Layout';
import { AuthPage } from './pages/AuthPage';
import { OverviewPage } from './pages/OverviewPage';
import { HeatmapPage } from './pages/HeatmapPage';
import { QuestionsPage } from './pages/QuestionsPage';
import { QuestionDetailPage } from './pages/QuestionDetailPage';
import { HistoryPage } from './pages/HistoryPage';
import { AIInsightsPage } from './pages/AIInsightsPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { SimilarityLab } from './pages/SimilarityLab';
import { SettingsPage } from './pages/SettingsPage';

function AppRoutes() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#090b14] text-slate-400 flex items-center justify-center text-sm">
        Loading LeetShield...
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<OverviewPage />} />
        <Route path="/heatmap" element={<HeatmapPage />} />
        <Route path="/questions" element={<QuestionsPage />} />
        <Route path="/questions/:slug" element={<QuestionDetailPage />} />
        <Route path="/history" element={<HistoryPage />} />
        <Route path="/insights" element={<AIInsightsPage />} />
        {DEMO&&<Route path="/lab" element={<SimilarityLab />} />}
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}

export function App() {
  if(window.location.pathname.replace(/\/$/,'')==='/privacy')return <PrivacyPage />;
  const Router=DEMO?HashRouter:BrowserRouter;
  return (
    <Router>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </Router>
  );
}

export default App;
