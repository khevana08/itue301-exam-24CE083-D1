import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ParcelCard from '../components/ParcelCard';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const MyParcelsPage = () => {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const fetchMyParcels = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_URL}/api/v1/parcels/my`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      if (!res.ok) {
        throw new Error('Failed to fetch parcels');
      }

      const data = await res.json();
      setParcels(data.parcels || []);
    } catch (err) {
      setError('Unable to load your parcels. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [token, logout, navigate]);

  useEffect(() => {
    fetchMyParcels();
  }, [fetchMyParcels]);

  const handleCancel = async (trackingId) => {
    const target = parcels.find((p) => p.trackingId === trackingId);
    if (!target) return;

    try {
      const res = await fetch(`${API_URL}/api/v1/parcels/${target._id}/cancel`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Could not cancel parcel.');
        return;
      }

      setParcels((prev) =>
        prev.map((p) => (p._id === data.parcel._id ? data.parcel : p))
      );
    } catch (err) {
      setError('Unable to cancel parcel. Please try again.');
    }
  };

  // Derived filtered list at render time without a new API request
  const filteredParcels = parcels.filter((p) => {
    const matchesStatus = statusFilter === 'All' || p.status === statusFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      p.trackingId.toLowerCase().includes(q) ||
      p.destinationCity.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const bookedCount = parcels.filter((p) => p.status === 'booked').length;
  const activeCount = parcels.filter((p) =>
    ['in-transit', 'out-for-delivery'].includes(p.status)
  ).length;
  const deliveredCount = parcels.filter((p) => p.status === 'delivered').length;

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">My Parcels</h1>
          <p className="page-subtitle">Track shipments, search by tracking ID, or cancel booked parcels</p>
        </div>

        <div className="toolbar">
          <input
            type="text"
            className="search-input"
            placeholder="Search tracking ID or city..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <select
            id="statusFilter"
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{
              padding: '0.55rem 0.85rem',
              borderRadius: '10px',
              border: '1.5px solid #cbd5e1',
              backgroundColor: '#ffffff',
              fontWeight: 600,
              fontSize: '0.9rem',
            }}
          >
            <option value="All">All</option>
            <option value="booked">booked</option>
            <option value="in-transit">in-transit</option>
            <option value="out-for-delivery">out-for-delivery</option>
            <option value="delivered">delivered</option>
            <option value="cancelled">cancelled</option>
          </select>
          <button type="button" className="btn btn-ghost" onClick={fetchMyParcels}>
            ↻ Refresh
          </button>
        </div>
      </div>

      {!loading && !error && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">Total Parcels</div>
            <div className="stat-value">{parcels.length}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Booked</div>
            <div className="stat-value" style={{ color: '#2563eb' }}>{bookedCount}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">In Delivery</div>
            <div className="stat-value" style={{ color: '#ea580c' }}>{activeCount}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Delivered</div>
            <div className="stat-value" style={{ color: '#16a34a' }}>{deliveredCount}</div>
          </div>
        </div>
      )}

      {loading && (
        <div className="card" style={{ textAlign: 'center', color: '#64748b' }}>
          Loading your parcels...
        </div>
      )}

      {error && <div className="alert-error">{error}</div>}

      {!loading && !error && filteredParcels.length === 0 && (
        <div className="card" style={{ textAlign: 'center', color: '#64748b' }}>
          <p style={{ marginBottom: '1rem' }}>
            No parcels found{statusFilter !== 'All' ? ` with status "${statusFilter}"` : ''}.
          </p>
          <Link to="/book" className="btn btn-primary">
            Book a New Parcel
          </Link>
        </div>
      )}

      <div className="parcel-grid">
        {filteredParcels.map((parcel) => (
          <ParcelCard
            key={parcel._id || parcel.trackingId}
            trackingId={parcel.trackingId}
            destinationCity={parcel.destinationCity}
            weightKg={parcel.weightKg}
            serviceType={parcel.serviceType}
            status={parcel.status}
            charge={parcel.charge}
            onCancel={handleCancel}
          />
        ))}
      </div>
    </div>
  );
};

export default MyParcelsPage;
