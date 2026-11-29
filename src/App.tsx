import { useState } from 'react';
import {
  ModelFactory,
  type SerializedItem,
  type SerializedUser,
} from './models/ReTraceModels';
import { setAuthToken } from './services/api';
import { LandingPage, type PublicSubView } from './components/LandingPage';
import { LoginPage, RegisterPage } from './components/AuthPages';
import { UserPortal, type UserTab } from './components/UserPortal';
import { AdminPortal } from './components/AdminPortal';
import { ItemDetailModal } from './components/ItemDetailModal';
import { ThemeProvider } from './components/ThemeContext';

type AppRoute = 'landing' | 'login' | 'register' | 'user-portal' | 'admin-portal';

export default function App() {
  const [route, setRoute] = useState<AppRoute>('landing');
  const [publicSubView, setPublicSubView] = useState<PublicSubView>('home');
  const [currentUser, setCurrentUser] = useState<SerializedUser | null>(null);
  const [userInitialTab, setUserInitialTab] = useState<UserTab>('dashboard');
  const [pendingUserTab, setPendingUserTab] = useState<UserTab | null>(null);
  const [selectedItem, setSelectedItem] = useState<SerializedItem | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const triggerRefresh = () => setRefreshKey((k) => k + 1);

  const handleAuthenticated = (user: SerializedUser) => {
    setCurrentUser(user);
    const hydrated = ModelFactory.hydrateUser(user);
    if (hydrated.canAccessAdminPanel()) {
      setPendingUserTab(null);
      setRoute('admin-portal');
    } else {
      setUserInitialTab(pendingUserTab || 'dashboard');
      setPendingUserTab(null);
      setRoute('user-portal');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = () => {
    setAuthToken(null);
    setCurrentUser(null);
    setPendingUserTab(null);
    setRoute('landing');
    setPublicSubView('home');
    triggerRefresh();
  };

  const handleQuickReport = (type: 'lost' | 'found') => {
    const targetTab: UserTab = type === 'lost' ? 'report-lost' : 'report-found';
    if (!currentUser) {
      setPendingUserTab(targetTab);
      setRoute('login');
      return;
    }
    const hydrated = ModelFactory.hydrateUser(currentUser);
    if (hydrated.canAccessAdminPanel()) {
      setRoute('admin-portal');
    } else {
      setUserInitialTab(targetTab);
      setRoute('user-portal');
    }
  };

  const handleNavigatePortal = () => {
    if (!currentUser) {
      setRoute('login');
      return;
    }
    const hydrated = ModelFactory.hydrateUser(currentUser);
    setRoute(hydrated.canAccessAdminPanel() ? 'admin-portal' : 'user-portal');
  };

  return (
    <ThemeProvider>
      {route === 'landing' && (
        <LandingPage
          currentUser={currentUser}
          subView={publicSubView}
          onChangeSubView={setPublicSubView}
          onNavigateLogin={() => setRoute('login')}
          onNavigateRegister={() => setRoute('register')}
          onNavigatePortal={handleNavigatePortal}
          onQuickReport={handleQuickReport}
          onSelectItem={(item) => setSelectedItem(item)}
          refreshKey={refreshKey}
        />
      )}

      {route === 'login' && (
        <LoginPage
          onSuccess={handleAuthenticated}
          onBackHome={() => {
            setPendingUserTab(null);
            setRoute('landing');
          }}
          onGoRegister={() => setRoute('register')}
        />
      )}

      {route === 'register' && (
        <RegisterPage
          onSuccess={handleAuthenticated}
          onBackHome={() => {
            setPendingUserTab(null);
            setRoute('landing');
          }}
          onGoLogin={() => setRoute('login')}
        />
      )}

      {route === 'user-portal' && currentUser && currentUser.role === 'normal_user' && (
        <UserPortal
          user={currentUser}
          initialTab={userInitialTab}
          onUserUpdated={(updated) => setCurrentUser(updated)}
          onSelectItem={(item) => setSelectedItem(item)}
          onLogout={handleLogout}
          onBackPublic={() => {
            setRoute('landing');
            setPublicSubView('home');
            triggerRefresh();
          }}
          refreshKey={refreshKey}
        />
      )}

      {route === 'admin-portal' && currentUser && currentUser.role === 'administrator' && (
        <AdminPortal
          admin={currentUser}
          onLogout={handleLogout}
          onBackPublic={() => {
            setRoute('landing');
            setPublicSubView('home');
            triggerRefresh();
          }}
          onDataMutated={triggerRefresh}
        />
      )}

      <ItemDetailModal
        item={selectedItem}
        currentUser={currentUser}
        onClose={() => setSelectedItem(null)}
        onRequireAuth={() => setRoute('login')}
        onClaimSubmitted={() => {
          triggerRefresh();
        }}
      />
    </ThemeProvider>
  );
}
