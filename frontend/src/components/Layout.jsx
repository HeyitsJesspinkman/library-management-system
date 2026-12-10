import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Layout = ({ children, title }) => {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className="app-layout">
      <div
        className={`sidebar-overlay ${sidebarOpen ? 'show' : ''}`}
        onClick={closeSidebar}
      />

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <span style={{ fontSize: '1.5rem' }}>📚</span>
          <h1>LibraryMS</h1>
        </div>

        <nav className="sidebar-nav">
          <NavLink to="/dashboard" className="nav-link" onClick={closeSidebar}>
            🏠 Dashboard
          </NavLink>
          <NavLink to="/books" className="nav-link" onClick={closeSidebar}>
            📖 Books
          </NavLink>
          <NavLink to="/my-borrowings" className="nav-link" onClick={closeSidebar}>
            📋 My Borrowings
          </NavLink>

          {isAdmin && (
            <>
              <div
                style={{
                  padding: '0.75rem 1.5rem 0.35rem',
                  fontSize: '0.7rem',
                  color: '#64748b',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                }}
              >
                Admin
              </div>
              <NavLink to="/admin/books/add" className="nav-link" onClick={closeSidebar}>
                ➕ Add Book
              </NavLink>
              <NavLink to="/admin/borrowings" className="nav-link" onClick={closeSidebar}>
                📊 All Borrowings
              </NavLink>
            </>
          )}
        </nav>

        <div className="sidebar-footer">
          <div style={{ fontSize: '0.85rem', marginBottom: '0.5rem' }}>
            <strong>{user?.name}</strong>
            <div style={{ color: '#94a3b8', fontSize: '0.8rem' }}>
              {user?.role === 'admin' ? 'Administrator' : 'Student'}
            </div>
          </div>
          <button className="btn btn-secondary btn-sm btn-block" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </aside>

      <div className="main-content">
        <header className="page-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <button className="menu-toggle" onClick={() => setSidebarOpen(true)}>
              ☰
            </button>
            <h2>{title}</h2>
          </div>
        </header>
        <div className="page-body">{children}</div>
      </div>
    </div>
  );
};

export default Layout;
