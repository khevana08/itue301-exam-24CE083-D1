import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const BookParcelPage = () => {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('2');
  const [serviceType, setServiceType] = useState('standard');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedTrackingId, setBookedTrackingId] = useState('');

  useEffect(() => {
    const fetchHubs = async () => {
      try {
        const res = await fetch(`${API_URL}/api/v1/hubs`);
        const data = await res.json();
        if (res.ok && Array.isArray(data.hubs)) {
          setHubs(data.hubs);
          const firstOperational = data.hubs.find((h) => h.isOperational);
          if (firstOperational) {
            setOriginHubId(firstOperational._id);
          }
        }
      } catch (err) {
        setError('Unable to load hubs.');
      }
    };
    fetchHubs();
  }, []);

  // Derived during render from state values (not stored in separate state)
  const numericWeight = Number(weightKg) || 0;
  const baseCharge = numericWeight > 0 ? 50 + 20 * numericWeight : 0;
  const estimatedCharge = Math.round(
    serviceType === 'express' ? baseCharge * 1.5 : baseCharge
  );

  const selectedHub = hubs.find((h) => h._id === originHubId);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedTrackingId('');
    setSubmitting(true);

    try {
      const res = await fetch(`${API_URL}/api/v1/parcels`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          originHubId,
          destinationCity,
          weightKg: Number(weightKg),
          serviceType,
        }),
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Failed to book parcel.');
        return;
      }

      setBookedTrackingId(data.parcel.trackingId);
      setDestinationCity('');
      setWeightKg('2');
      setServiceType('standard');
    } catch (err) {
      setError('Network error while booking parcel.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Book a Parcel</h1>
          <p className="page-subtitle">Choose an operational dispatch hub and get an instant fare quote</p>
        </div>
      </div>

      {error && <div className="alert-error">{error}</div>}
      {bookedTrackingId && (
        <div className="alert-success" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          <span>
            Parcel booked successfully! Tracking ID: <strong>{bookedTrackingId}</strong>
          </span>
          <Link to="/my-parcels" className="btn btn-primary" style={{ padding: '0.4rem 0.9rem', fontSize: '0.84rem' }}>
            Track in My Parcels →
          </Link>
        </div>
      )}

      <div className="booking-layout">
        <div className="card">
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="originHub">Origin Hub</label>
              <select
                id="originHub"
                value={originHubId}
                onChange={(e) => setOriginHubId(e.target.value)}
                required
              >
                <option value="">-- Select Origin Hub --</option>
                {hubs.map((hub) => (
                  <option key={hub._id} value={hub._id} disabled={!hub.isOperational}>
                    {hub.name} ({hub.city} - {hub.pincode}){!hub.isOperational ? ' [Inactive]' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="destinationCity">Destination City</label>
              <input
                id="destinationCity"
                type="text"
                value={destinationCity}
                onChange={(e) => setDestinationCity(e.target.value)}
                required
                placeholder="e.g. Surat, Mumbai, Delhi"
              />
            </div>

            <div className="form-group">
              <label htmlFor="weightKg">Parcel Weight (0.1 – 30 kg)</label>
              <input
                id="weightKg"
                type="number"
                step="0.1"
                min="0.1"
                max="30"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>Service Type</label>
              <div className="service-options">
                <button
                  type="button"
                  className={`service-option ${serviceType === 'standard' ? 'selected' : ''}`}
                  onClick={() => setServiceType('standard')}
                >
                  <div style={{ fontWeight: 700, color: '#0f172a' }}>Standard</div>
                  <div style={{ fontSize: '0.8rem', color: '#64748b' }}>3–5 business days · 1.0×</div>
                </button>
                <button
                  type="button"
                  className={`service-option ${serviceType === 'express' ? 'selected' : ''}`}
                  onClick={() => setServiceType('express')}
                >
                  <div style={{ fontWeight: 700, color: '#0f172a' }}>Express ⚡</div>
                  <div style={{ fontSize: '0.8rem', color: '#64748b' }}>1–2 business days · 1.5×</div>
                </button>
              </div>
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
              {submitting ? 'Booking Parcel...' : 'Confirm & Book Parcel'}
            </button>
          </form>
        </div>

        <div className="estimate-box">
          <div style={{ fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: '#94a3b8', fontWeight: 700 }}>
            Live Fare Summary
          </div>
          <div className="estimate-amount">
            Estimated charge: ₹{estimatedCharge}
          </div>
          <div className="estimate-row">
            <span>Origin Hub</span>
            <span>{selectedHub ? selectedHub.city : '—'}</span>
          </div>
          <div className="estimate-row">
            <span>Destination</span>
            <span>{destinationCity || '—'}</span>
          </div>
          <div className="estimate-row">
            <span>Base Fee</span>
            <span>₹50</span>
          </div>
          <div className="estimate-row">
            <span>Weight ({numericWeight} kg × ₹20)</span>
            <span>₹{Math.round(20 * numericWeight)}</span>
          </div>
          <div className="estimate-row">
            <span>Service Multiplier</span>
            <span>{serviceType === 'express' ? '1.5× (Express)' : '1.0× (Standard)'}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BookParcelPage;
