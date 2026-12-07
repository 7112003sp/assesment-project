import { useCallback, useEffect, useState } from 'react';
import { api, getTodayDateString } from './api';
import AuthForm from './components/AuthForm';
import ReadingForm from './components/ReadingForm';
import ReadingsList from './components/ReadingsList';
import ReportsPanel from './components/ReportsPanel';

export default function App() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  const [readings, setReadings] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);

  const [selectedDate, setSelectedDate] = useState(getTodayDateString);
  const [reports, setReports] = useState(null);
  const [loadingReports, setLoadingReports] = useState(false);

  const [editingReading, setEditingReading] = useState(null);
  const [bannerError, setBannerError] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('sweety_token');
    if (!token) {
      setCheckingAuth(false);
      return;
    }

    api
      .getMe()
      .then((data) => setUser(data.user))
      .catch(() => localStorage.removeItem('sweety_token'))
      .finally(() => setCheckingAuth(false));
  }, []);

  const loadReadings = useCallback(async (targetPage = page) => {
    const data = await api.getReadings(targetPage, 10);
    if (data.readings.length === 0 && targetPage > 1) {
      setPage(targetPage - 1);
      return;
    }
    setReadings(data.readings);
    setPagination(data.pagination);
  }, [page]);

  const loadReports = useCallback(async (date) => {
    setLoadingReports(true);
    try {
      const data = await api.getReports(date);
      setReports(data);
    } finally {
      setLoadingReports(false);
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    loadReadings(page).catch((err) => setBannerError(err.message));
  }, [user, page, loadReadings]);

  useEffect(() => {
    if (!user) return;
    loadReports(selectedDate).catch((err) => setBannerError(err.message));
  }, [user, selectedDate, loadReports]);

  async function handleSaveReading(payload) {
    setBannerError('');
    if (editingReading) {
      await api.updateReading(editingReading.id, payload);
      setEditingReading(null);
    } else {
      await api.createReading(payload);
    }
    await Promise.all([loadReadings(page), loadReports(selectedDate)]);
  }

  async function handleDeleteReading(id) {
    setBannerError('');
    try {
      await api.deleteReading(id);
      if (editingReading && editingReading.id === id) {
        setEditingReading(null);
      }
      await Promise.all([loadReadings(page), loadReports(selectedDate)]);
    } catch (err) {
      setBannerError(err.message);
    }
  }

  function handleLogout() {
    localStorage.removeItem('sweety_token');
    setUser(null);
    setReadings([]);
    setReports(null);
    setEditingReading(null);
  }

  if (checkingAuth) {
    return (
      <div className="container">
        <div className="empty-state">Loading Sweety...</div>
      </div>
    );
  }

  if (!user) {
    return <AuthForm onAuthSuccess={(loggedInUser) => setUser(loggedInUser)} />;
  }

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <h1>Sweety</h1>
            <span>Blood Glucose Tracker</span>
          </div>
          <div className="user-bar">
            <span>Hi, {user.name}</span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
              Log Out
            </button>
          </div>
        </div>
      </header>

      <main className="container">
        {bannerError && <div className="alert-error">{bannerError}</div>}

        <div className="dashboard-grid">
          <div className="stack">
            <ReadingForm
              editingReading={editingReading}
              onSave={handleSaveReading}
              onCancelEdit={() => setEditingReading(null)}
            />
            <ReadingsList
              readings={readings}
              pagination={pagination}
              onEdit={(r) => setEditingReading(r)}
              onDelete={handleDeleteReading}
              onPageChange={(newPage) => setPage(newPage)}
            />
          </div>

          <ReportsPanel
            selectedDate={selectedDate}
            onDateChange={(d) => d && setSelectedDate(d)}
            reports={reports}
            loading={loadingReports}
          />
        </div>
      </main>
    </>
  );
}
