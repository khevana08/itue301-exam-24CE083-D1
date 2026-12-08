import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

const AgentPanel = () => {
  const { token, role, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  if (role !== 'agent') {
    return <Navigate to="/my-parcels" replace />;
  }

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setError('');
      try {
        const [hubRes, parcelRes] = await Promise.all([
          fetch(`${API_URL}/api/v1/hubs`),
          fetch(`${API_URL}/api/v1/parcels`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);

        if (parcelRes.status === 401) {
          logout();
          navigate('/');
          return;
        }

        const hubData = await hubRes.json();
        const parcelData = await parcelRes.json();
        setHubs(hubData.hubs || []);
        setParcels(parcelData.parcels || []);
      } catch (err) {
        setError('Unable to load agent data.');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [token, logout, navigate]);

  const handleToggleHub = async (hubId) => {
    try {
      const res = await fetch(`${API_URL}/api/v1/hubs/${hubId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Failed to update hub.');
        return;
      }
      setHubs((prev) => prev.map((h) => (h._id === data.hub._id ? data.hub : h)));
    } catch (err) {
      setError('Network error while updating hub.');
    }
  };

  const handleAdvanceStatus = async (parcel) => {
    const idx = FLOW.indexOf(parcel.status);
    if (idx === -1 || idx >= FLOW.length - 1) return;
    const nextStatus = FLOW[idx + 1];

    try {
      const res = await fetch(`${API_URL}/api/v1/parcels/${parcel._id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Failed to update parcel status.');
        return;
      }
      setParcels((prev) =>
        prev.map((p) => (p._id === data.parcel._id ? { ...p, status: data.parcel.status } : p))
      );
    } catch (err) {
      setError('Network error while updating parcel status.');
    }
  };

  return (
    <div className="container">
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h2>Agent Operations Panel</h2>
        <p style={{ marginTop: '0.4rem', color: '#475569' }}>
          Manage courier hub availability and advance parcel delivery statuses sequentially.
        </p>
      </div>

      {error && <div className="alert-error">{error}</div>}
      {loading && <p>Loading agent tools…</p>}

      {!loading && (
        <>
          <div className="card" style={{ marginBottom: '1.5rem' }}>
            <h3 style={{ marginBottom: '1rem' }}>Courier Hubs (Cache Invalidated on Toggle)</h3>
            <div style={{ display: 'grid', gap: '0.75rem' }}>
              {hubs.map((hub) => (
                <div
                  key={hub._id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.75rem 1rem',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                  }}
                >
                  <div>
                    <strong>{hub.name}</strong> — {hub.city} ({hub.pincode}){' '}
                    <span
                      className="status-pill"
                      style={{
                        marginLeft: '0.5rem',
                        backgroundColor: hub.isOperational ? '#16a34a' : '#dc2626',
                      }}
                    >
                      {hub.isOperational ? 'Operational' : 'Inactive'}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => handleToggleHub(hub._id)}
                  >
                    Toggle Status
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <h3 style={{ marginBottom: '1rem' }}>Parcel Status Updates</h3>
            <div style={{ display: 'grid', gap: '0.75rem' }}>
              {parcels.map((parcel) => {
                const idx = FLOW.indexOf(parcel.status);
                const nextStatus = idx !== -1 && idx < FLOW.length - 1 ? FLOW[idx + 1] : null;
                return (
                  <div
                    key={parcel._id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '0.75rem',
                      padding: '0.75rem 1rem',
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                    }}
                  >
                    <div>
                      <strong>{parcel.trackingId}</strong> → {parcel.destinationCity} ({parcel.weightKg} kg,{' '}
                      {parcel.serviceType}) — <strong>{parcel.status}</strong>
                    </div>
                    {nextStatus ? (
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => handleAdvanceStatus(parcel)}
                      >
                        Mark as {nextStatus}
                      </button>
                    ) : (
                      <span style={{ color: '#64748b', fontSize: '0.85rem' }}>No further transitions</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default AgentPanel;
