import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import SignUp from './pages/public/SignUp';
import SignIn from './pages/public/SignIn';
import ForgotPassword from './pages/public/ForgotPassword';
import Dashboard from './pages/protected/Dashboard';
import FindClients from './pages/protected/FindClients';
import ManageClients from './pages/protected/ManageClients';
import SendAINewsletterPage from './pages/protected/Sendainewsletterpage';
import ConfirmEmail from './pages/protected/ConfirmEmail';
import SearchHistory from './pages/protected/SearchHistory';
import BrandsPage from './pages/protected/BrandsPage';
import AccountReviewPage from './pages/protected/AccountReviewPage';
import SubmissionReviewPage from './pages/protected/SubmissionReviewPage';
import ResetPassword from './pages/public/ResetPassword';
import PaymentCallbackPage from './pages/public/PaymentCallbackPage';
import ProtectedRoute from './components/ProtectedRoute';
import PublicRoute from './components/PublicRoute';
import { useEffect, useState } from 'react';
import { useAuthStore } from './store/useAuthStore';
import { loadPersistedAuth } from './services/authService';
import ProtectedLayout from './components/ProtectedLayout';
import { ImportProgressBar } from './components/ImportProgressBar';
import { ImportProgressModal } from './components/modal/ImportProgressModal';
import { useImportStore } from './store/useImportStore';
import ImportSuccessModal from './components/modal/ImportSuccessModal';
import { clientService } from './services/clientService';

function App() {
  const setInitialized = useAuthStore((s) => s.setInitialized);
  const isInitialized = useAuthStore((s) => s.isInitialized);
  const [showImportProgressModal, setShowImportProgressModal] = useState(false);
  const { showSuccessModal, importedCount, duplicateCount, invalidCount, dismissSuccessModal, backendJobId, cancelImport } = useImportStore();

  useEffect(() => {
    const stored = loadPersistedAuth();
    if (stored?.token) {
      useAuthStore.getState().setAuth(stored.token, stored.user);
    }
    setInitialized(true);
  }, [setInitialized]);

  if (!isInitialized) {
    return <div className="flex h-screen items-center justify-center">Loading...</div>;
  }

  return (
    <Router>
      <ImportProgressBar
        variant="top"
        onShowModal={() => setShowImportProgressModal(true)}
        onCancel={async () => {
          console.log('[App] Top progress bar cancel clicked, backendJobId:', backendJobId);
          if (backendJobId) {
            try {
              console.log('[App] Calling cancelImport for job:', backendJobId);
              await clientService.cancelImport(backendJobId);
              cancelImport();
            } catch (error) {
              console.error('Error cancelling import:', error);
            }
          }
        }}
      />
      {showImportProgressModal && (
        <ImportProgressModal
          onClose={() => setShowImportProgressModal(false)}
        />
      )}
      {showSuccessModal && (
        <ImportSuccessModal
          count={importedCount}
          duplicateCount={duplicateCount}
          invalidCount={invalidCount}
          onClose={dismissSuccessModal}
        />
      )}
      <Routes>
        {/* Auth Routes (Guest Only) */}
        <Route element={<PublicRoute />}>
          <Route path="/signUp" element={<SignUp />} />
          <Route path="/signIn" element={<SignIn />} />
          <Route path="/forgotPassword" element={<ForgotPassword />} />
          <Route path="/confirm-email/:token" element={<ConfirmEmail />} />
          <Route path="/reset-password/:token" element={<ResetPassword />} />
        </Route>

        {/* Public Routes (Accessible to both authenticated and unauthenticated users) */}
        <Route path="/payment/callback" element={<PaymentCallbackPage />} />
        
        {/* Protected Routes (Authenticated Only) */}
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/find-clients" element={<FindClients />} />
          <Route path="/manage-clients" element={<ManageClients />} />
          <Route element={<ProtectedLayout/>}>
            <Route path="/news-letter" element={<Navigate to="/news-letter/brands" replace />} />
            <Route path="/news-letter/brands" element={<BrandsPage />} />
            <Route path="/news-letter/brands/:brandId" element={<SendAINewsletterPage />} />
          </Route>
          <Route path="/account-review" element={<AccountReviewPage />} />
          <Route path="/submission-review" element={<SubmissionReviewPage />} />
          <Route path="/search-history" element={<SearchHistory />} />
        </Route>

        {/* Redirect root to dashboard (Guards will handle guest vs user) */}
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        
        {/* Catch all route - 404 */}
        <Route path="*" element={<div className="flex h-screen items-center justify-center">404 - Not Found</div>} />
      </Routes>
    </Router>
  );
}

export default App;
