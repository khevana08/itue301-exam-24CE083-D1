import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const BookParcelPage = () => {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('1');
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
      setWeightKg('1');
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
          <p className="page-subtitle">Select an operational origin hub and get an instant rate estimate</p>
        </div>
      </div>

      {error && <div className="alert-error">{error}</div>}
      {bookedTrackingId && (
        <div className="alert-success">
          Parcel booked successfully! Your Tracking ID: <strong>{bookedTrackingId}</strong>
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
                  <option key={hub._id} value={hub._id}>
                    {hub.name} ({hub.city}){!hub.isOperational ? ' [Inactive]' : ''}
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

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label htmlFor="weightKg">Weight (kg)</label>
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
                <label htmlFor="serviceType">Service Type</label>
                <select
                  id="serviceType"
                  value={serviceType}
                  onChange={(e) => setServiceType(e.target.value)}
                >
                  <option value="standard">Standard</option>
                  <option value="express">Express (1.5×)</option>
                </select>
              </div>
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
              {submitting ? 'Booking Parcel...' : 'Confirm & Book Parcel'}
            </button>
          </form>
        </div>

        <div className="estimate-box">
          <div style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: '#94a3b8', fontWeight: 700 }}>
            Live Fare Summary
          </div>
          <div className="estimate-amount">
            Estimated charge: ₹{estimatedCharge}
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
