import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { toast } from 'react-toastify';

const BookDetail = () => {
  const { id } = useParams();
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [borrowing, setBorrowing] = useState(false);

  useEffect(() => {
    const fetchBook = async () => {
      try {
        const res = await api.get(`/books/${id}`);
        setBook(res.data.data);
      } catch (err) {
        toast.error('Book not found');
        navigate('/books');
      } finally {
        setLoading(false);
      }
    };
    fetchBook();
  }, [id, navigate]);

  const handleBorrow = async () => {
    setBorrowing(true);
    try {
      await api.post('/borrowings', { bookId: id });
      toast.success('Book borrowed successfully!');
      const res = await api.get(`/books/${id}`);
      setBook(res.data.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to borrow book');
    } finally {
      setBorrowing(false);
    }
  };

  if (loading) {
    return (
      <Layout title="Book Details">
        <div className="loading"><div className="spinner"></div></div>
      </Layout>
    );
  }

  if (!book) return null;

  return (
    <Layout title="Book Details">
      <div className="card" style={{ maxWidth: 700 }}>
        <div style={{ marginBottom: '1rem' }}>
          <Link to="/books" style={{ color: 'var(--primary)', fontSize: '0.9rem' }}>← Back to Books</Link>
        </div>

        <h2 style={{ fontSize: '1.5rem', marginBottom: '0.35rem' }}>{book.title}</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>by {book.author}</p>

        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
          {book.category && <span className="badge badge-info">{book.category}</span>}
          {book.available_copies > 0 ? (
            <span className="badge badge-success">Available</span>
          ) : (
            <span className="badge badge-danger">Unavailable</span>
          )}
        </div>

        <div style={{ display: 'grid', gap: '0.75rem', marginBottom: '1.5rem' }}>
          <div><strong>ISBN:</strong> {book.isbn || '—'}</div>
          <div>
            <strong>Copies:</strong> {book.available_copies} available / {book.total_copies} total
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          {book.available_copies > 0 && (
            <button className="btn btn-primary" onClick={handleBorrow} disabled={borrowing}>
              {borrowing ? 'Borrowing...' : 'Borrow Book'}
            </button>
          )}
          {isAdmin && (
            <Link to={`/admin/books/edit/${book.id}`} className="btn btn-secondary">Edit Book</Link>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default BookDetail;
