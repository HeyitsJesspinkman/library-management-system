import { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import api from '../services/api';
import { toast } from 'react-toastify';

const AdminBorrowings = () => {
  const [borrowings, setBorrowings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');

  const fetchBorrowings = async (status = '') => {
    setLoading(true);
    try {
      const params = status ? { status } : {};
      const res = await api.get('/borrowings', { params });
      setBorrowings(res.data.data || []);
    } catch (err) {
      toast.error('Failed to load borrowings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBorrowings();
  }, []);

  const handleFilter = (status) => {
    setFilter(status);
    fetchBorrowings(status);
  };

  const formatDate = (date) => {
    if (!date) return '—';
    return new Date(date).toLocaleDateString('en-IN', {
      day: 'numeric', month: 'short', year: 'numeric',
    });
  };

  return (
    <Layout title="All Borrowings">
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
        <button className={`btn btn-sm ${filter === '' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => handleFilter('')}>All</button>
        <button className={`btn btn-sm ${filter === 'borrowed' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => handleFilter('borrowed')}>Borrowed</button>
        <button className={`btn btn-sm ${filter === 'returned' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => handleFilter('returned')}>Returned</button>
      </div>

      {loading ? (
        <div className="loading"><div className="spinner"></div></div>
      ) : borrowings.length === 0 ? (
        <div className="empty-state"><p>No borrowing records found.</p></div>
      ) : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Student</th>
                <th>Book</th>
                <th>Borrowed</th>
                <th>Due Date</th>
                <th>Returned</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {borrowings.map((b) => (
                <tr key={b.id}>
                  <td>
                    <div>{b.user?.name || '—'}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{b.user?.email}</div>
                  </td>
                  <td>{b.book?.title || '—'}</td>
                  <td>{formatDate(b.borrowed_at)}</td>
                  <td>{formatDate(b.due_date)}</td>
                  <td>{formatDate(b.returned_at)}</td>
                  <td>
                    {b.status === 'borrowed' && <span className="badge badge-warning">Borrowed</span>}
                    {b.status === 'returned' && <span className="badge badge-success">Returned</span>}
                    {b.status === 'overdue' && <span className="badge badge-danger">Overdue</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Layout>
  );
};

export default AdminBorrowings;
