import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import Layout from '../components/Layout';
import api from '../services/api';
import { toast } from 'react-toastify';

const EditBook = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: '',
    author: '',
    isbn: '',
    category: '',
    total_copies: 1,
  });

  useEffect(() => {
    const fetchBook = async () => {
      try {
        const res = await api.get(`/books/${id}`);
        const b = res.data.data;
        setForm({
          title: b.title || '',
          author: b.author || '',
          isbn: b.isbn || '',
          category: b.category || '',
          total_copies: b.total_copies || 1,
        });
      } catch (err) {
        toast.error('Book not found');
        navigate('/books');
      } finally {
        setLoading(false);
      }
    };
    fetchBook();
  }, [id, navigate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        total_copies: Number(form.total_copies) || 1,
      };
      await api.put(`/books/${id}`, payload);
      toast.success('Book updated successfully!');
      navigate('/books');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update book');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Layout title="Edit Book">
        <div className="loading"><div className="spinner"></div></div>
      </Layout>
    );
  }

  return (
    <Layout title="Edit Book">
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
              <input name="category" className="form-control" value={form.category} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label>Total Copies *</label>
              <input name="total_copies" type="number" className="form-control" value={form.total_copies} onChange={handleChange} min="1" required />
            </div>
          </div>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Update Book'}
          </button>
        </form>
      </div>
    </Layout>
  );
};

export default EditBook;
