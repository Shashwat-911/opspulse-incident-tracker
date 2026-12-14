import { useCallback, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Navbar } from './components/Navbar.jsx';
import { IncidentDetailPage } from './pages/IncidentDetailPage.jsx';
import { IncidentsPage } from './pages/IncidentsPage.jsx';
import { RunbooksPage } from './pages/RunbooksPage.jsx';

export function App() {
  const [toast, setToast] = useState(null);

  const notify = useCallback((message, isError = false) => {
    setToast({ message, isError });
    setTimeout(() => {
      setToast((current) => (current?.message === message ? null : current));
    }, 3500);
  }, []);

  return (
    <BrowserRouter>
      <div className="app-shell">
        <Navbar />
        <main className="main-container">
          <Routes>
            <Route path="/" element={<IncidentsPage onNotify={notify} />} />
            <Route path="/incidents/:id" element={<IncidentDetailPage onNotify={notify} />} />
            <Route path="/runbooks" element={<RunbooksPage onNotify={notify} />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        {toast && (
          <div className={`toast ${toast.isError ? 'error' : ''}`} role="status">
            {toast.message}
          </div>
        )}
      </div>
    </BrowserRouter>
  );
}

export default App;
