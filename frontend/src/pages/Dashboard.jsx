import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const Dashboard = () => {
  const { user, isAdmin } = useAuth();
  const [stats, setStats] = useState({ books: 0, available: 0, myBorrowings: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [booksRes, myRes] = await Promise.all([
          api.get('/books'),
          api.get('/borrowings/my'),
        ]);
        const books = booksRes.data.data || [];
        setStats({
          books: books.length,
          available: books.filter((b) => b.available_copies > 0).length,
          myBorrowings: (myRes.data.data || []).filter((b) => b.status === 'borrowed').length,
        });
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  return (
    <Layout title="Dashboard">
      <div style={{ marginBottom: '1.5rem' }}>
        <h3 style={{ fontSize: '1.25rem', marginBottom: '0.25rem' }}>
          Welcome back, {user?.name}!
        </h3>
        <p style={{ color: 'var(--text-muted)' }}>
          {isAdmin
            ? 'Manage books and monitor borrowing activity.'
            : 'Browse books and manage your borrowings.'}
        </p>
      </div>

      {loading ? (
        <div className="loading"><div className="spinner"></div></div>
      ) : (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="label">Total Books</div>
              <div className="value">{stats.books}</div>
            </div>
            <div className="stat-card">
              <div className="label">Available Books</div>
              <div className="value">{stats.available}</div>
            </div>
            <div className="stat-card">
              <div className="label">My Active Borrowings</div>
              <div className="value">{stats.myBorrowings}</div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <Link to="/books" className="btn btn-primary">Browse Books</Link>
            <Link to="/my-borrowings" className="btn btn-secondary">My Borrowings</Link>
            {isAdmin && (
              <Link to="/admin/books/add" className="btn btn-success">Add New Book</Link>
            )}
          </div>
        </>
      )}
    </Layout>
  );
};

export default Dashboard;
