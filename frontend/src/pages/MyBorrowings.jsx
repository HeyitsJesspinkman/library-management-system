import { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import api from '../services/api';
import { toast } from 'react-toastify';

const MyBorrowings = () => {
  const [borrowings, setBorrowings] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchBorrowings = async () => {
    setLoading(true);
    try {
      const res = await api.get('/borrowings/my');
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

  const handleReturn = async (id) => {
    try {
      await api.patch(`/borrowings/${id}/return`);
      toast.success('Book returned successfully!');
      fetchBorrowings();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to return book');
    }
  };

  const formatDate = (date) => {
    if (!date) return '—';
    return new Date(date).toLocaleDateString('en-IN', {
      day: 'numeric', month: 'short', year: 'numeric',
    });
  };

  return (
    <Layout title="My Borrowings">
      {loading ? (
        <div className="loading"><div className="spinner"></div></div>
      ) : borrowings.length === 0 ? (
        <div className="empty-state"><p>You have not borrowed any books yet.</p></div>
      ) : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Book</th>
                <th>Author</th>
                <th>Borrowed</th>
                <th>Due Date</th>
                <th>Returned</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {borrowings.map((b) => (
                <tr key={b.id}>
                  <td>{b.book?.title || '—'}</td>
                  <td>{b.book?.author || '—'}</td>
                  <td>{formatDate(b.borrowed_at)}</td>
                  <td>{formatDate(b.due_date)}</td>
                  <td>{formatDate(b.returned_at)}</td>
                  <td>
                    {b.status === 'borrowed' && <span className="badge badge-warning">Borrowed</span>}
                    {b.status === 'returned' && <span className="badge badge-success">Returned</span>}
                    {b.status === 'overdue' && <span className="badge badge-danger">Overdue</span>}
                  </td>
                  <td>
                    {b.status === 'borrowed' && (
                      <button className="btn btn-success btn-sm" onClick={() => handleReturn(b.id)}>
                        Return
                      </button>
                    )}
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

export default MyBorrowings;
