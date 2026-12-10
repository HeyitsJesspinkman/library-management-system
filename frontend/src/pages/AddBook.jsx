import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import Layout from '../components/Layout';
import api from '../services/api';
import { toast } from 'react-toastify';

const AddBook = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    title: '',
    author: '',
    isbn: '',
    category: '',
    total_copies: 1,
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        ...form,
        total_copies: Number(form.total_copies) || 1,
      };
      await api.post('/books', payload);
      toast.success('Book added successfully!');
      navigate('/books');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add book');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout title="Add Book">
      <div className="card" style={{ maxWidth: 600 }}>
        <div style={{ marginBottom: '1rem' }}>
          <Link to="/books" style={{ color: 'var(--primary)', fontSize: '0.9rem' }}>← Back to Books</Link>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Title *</label>
            <input name="title" className="form-control" value={form.title} onChange={handleChange} required />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Author *</label>
              <input name="author" className="form-control" value={form.author} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label>ISBN</label>
              <input name="isbn" className="form-control" value={form.isbn} onChange={handleChange} />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Category</label>
              <input name="category" className="form-control" value={form.category} onChange={handleChange} placeholder="e.g. Fiction, Science" />
            </div>
            <div className="form-group">
              <label>Total Copies *</label>
              <input name="total_copies" type="number" className="form-control" value={form.total_copies} onChange={handleChange} min="1" required />
            </div>
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Adding...' : 'Add Book'}
          </button>
        </form>
      </div>
    </Layout>
  );
};

export default AddBook;
