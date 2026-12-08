import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { registerUser } from '../api/services';
import { TruckIcon } from '../components/icons';

const FIELDS = [
  { name: 'name', label: 'Full name', type: 'text', placeholder: 'John Doe', autoComplete: 'name' },
  { name: 'email', label: 'Email', type: 'email', placeholder: 'you@example.com', autoComplete: 'email' },
  { name: 'password', label: 'Password', type: 'password', placeholder: 'At least 6 characters', autoComplete: 'new-password' },
  { name: 'phone', label: 'Mobile number', type: 'text', placeholder: '10 digits, starts 6-9', autoComplete: 'tel', pattern: '[6-9][0-9]{9}' },
];

export default function RegisterPage() {
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function handleChange(e) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await registerUser(form);
      navigate('/login');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <div className="auth-brand">
          <span className="brand-badge"><TruckIcon size={18} /></span>
          <span style={{ fontWeight: 800, fontSize: 19 }}>Swift Parcel</span>
        </div>
        <h1>Create your account</h1>
        <p className="sub">Book, track and manage your parcels in one place.</p>

        {error && <div className="form-error" role="alert">{error}</div>}

        <form onSubmit={handleSubmit}>
          {FIELDS.map(({ name, label, type, placeholder, autoComplete, pattern }) => (
            <div className="field" key={name}>
              <label htmlFor={name}>{label}</label>
              <input
                id={name}
                className="control"
                type={type}
                name={name}
                value={form[name]}
                onChange={handleChange}
                required
                autoComplete={autoComplete}
                placeholder={placeholder}
                pattern={pattern}
                title={pattern ? '10-digit Indian mobile number, starting 6-9' : undefined}
              />
            </div>
          ))}

          <button className="btn btn-primary btn-block" type="submit" disabled={loading}>
            {loading ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <p className="auth-foot">
          Already registered? <Link to="/login">Sign in instead</Link>
        </p>
      </div>
    </div>
  );
}
