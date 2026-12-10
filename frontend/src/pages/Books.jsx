import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { toast } from 'react-toastify';

const Books = () => {
  const { isAdmin } = useAuth();
  const [books, setBooks] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchBooks = async (q = '') => {
    setLoading(true);
    try {
      const params = q ? { search: q } : {};
      const res = await api.get('/books', { params });
      setBooks(res.data.data || []);
    } catch (err) {
      toast.error('Failed to load books');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBooks();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchBooks(search);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this book?')) return;
    try {
      await api.delete(`/books/${id}`);
      toast.success('Book deleted');
      setBooks((prev) => prev.filter((b) => b.id !== id));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    }
  };

  return (
    <Layout title="Books">
      <form className="search-bar" onSubmit={handleSearch}>
        <input
          type="text"
          className="form-control"
          placeholder="Search by title, author or ISBN..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button type="submit" className="btn btn-primary">Search</button>
        {search && (
          <button type="button" className="btn btn-secondary" onClick={() => { setSearch(''); fetchBooks(); }}>
            Clear
          </button>
        )}
        {isAdmin && (
          <Link to="/admin/books/add" className="btn btn-success">+ Add Book</Link>
        )}
      </form>

      {loading ? (
        <div className="loading"><div className="spinner"></div><p>Loading books...</p></div>
      ) : books.length === 0 ? (
        <div className="empty-state"><p>No books found.</p></div>
      ) : (
        <div className="books-grid">
          {books.map((book) => (
            <div key={book.id} className="book-card">
              <div className="book-card-body">
                <h3>{book.title}</h3>
                <p className="author">by {book.author}</p>
                {book.category && <span className="genre">{book.category}</span>}
                <div className="meta">
                  <div>ISBN: {book.isbn || '—'}</div>
                  <div>
                    Available: <strong>{book.available_copies}/{book.total_copies}</strong>
                  </div>
                  <div style={{ marginTop: '0.35rem' }}>
                    {book.available_copies > 0 ? (
                      <span className="badge badge-success">Available</span>
                    ) : (
                      <span className="badge badge-danger">Unavailable</span>
                    )}
                  </div>
                </div>
              </div>
              <div className="book-card-footer">
                <Link to={`/books/${book.id}`} className="btn btn-primary btn-sm">Details</Link>
                {isAdmin && (
                  <>
                    <Link to={`/admin/books/edit/${book.id}`} className="btn btn-secondary btn-sm">Edit</Link>
                    <button className="btn btn-danger btn-sm" onClick={() => handleDelete(book.id)}>Delete</button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </Layout>
  );
};

export default Books;
