import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

const STATUS_LABELS = {
  booked: 'Booked',
  'in-transit': 'In Transit',
  'out-for-delivery': 'Out for Delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

const STATUS_COLOR_MAP = {
  booked: '#2563eb',
  'in-transit': '#ea580c',
  'out-for-delivery': '#9333ea',
  delivered: '#16a34a',
  cancelled: '#64748b',
};

const AgentPanel = () => {
  const { token, role, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [parcels, setParcels] = useState([]);
  const [selectedParcelId, setSelectedParcelId] = useState(null);
  const [showCompleted, setShowCompleted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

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
        const loadedParcels = parcelData.parcels || [];
        setHubs(hubData.hubs || []);
        setParcels(loadedParcels);

        const firstActive = loadedParcels.find((p) =>
          ['booked', 'in-transit', 'out-for-delivery'].includes(p.status)
        );
        if (firstActive) {
          setSelectedParcelId(firstActive._id);
        }
      } catch (err) {
        setError('Unable to load agent data.');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [token, logout, navigate]);

  const handleToggleHub = async (hubId) => {
    setError('');
    setSuccessMsg('');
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
      setSuccessMsg(`Hub "${data.hub.name}" is now ${data.hub.isOperational ? 'Operational' : 'Inactive'}.`);
    } catch (err) {
      setError('Network error while updating hub.');
    }
  };

  const handleAdvanceStatus = async (parcel) => {
    const idx = FLOW.indexOf(parcel.status);
    if (idx === -1 || idx >= FLOW.length - 1) return;
    const nextStatus = FLOW[idx + 1];

    setError('');
    setSuccessMsg('');
    setUpdating(true);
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
      setSuccessMsg(
        `Parcel ${parcel.trackingId} updated: ${STATUS_LABELS[parcel.status]} → ${STATUS_LABELS[nextStatus]}`
      );
    } catch (err) {
      setError('Network error while updating parcel status.');
    } finally {
      setUpdating(false);
    }
  };

  const processingParcels = parcels.filter((p) =>
    ['booked', 'in-transit', 'out-for-delivery'].includes(p.status)
  );
  const visibleParcels = showCompleted ? parcels : processingParcels;
  const selectedParcel = parcels.find((p) => p._id === selectedParcelId) || null;
  const selectedFlowIndex = selectedParcel ? FLOW.indexOf(selectedParcel.status) : -1;
  const nextAllowedStatus =
    selectedFlowIndex !== -1 && selectedFlowIndex < FLOW.length - 1
      ? FLOW[selectedFlowIndex + 1]
      : null;

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Agent Operations Panel</h1>
          <p className="page-subtitle">
            Select a parcel that needs processing and advance its delivery status sequentially
          </p>
        </div>
      </div>

      {error && <div className="alert-error">{error}</div>}
      {successMsg && <div className="alert-success">{successMsg}</div>}
      {loading && <div className="card">Loading agent tools…</div>}

      {!loading && (
        <>
          <div className="booking-layout" style={{ marginBottom: '1.5rem' }}>
            {/* Step 1 & 2: View parcels needing processing & select one */}
            <div className="card">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '1rem',
                  gap: '0.5rem',
                  flexWrap: 'wrap',
                }}
              >
                <h3>
                  Parcels Needing Processing ({processingParcels.length})
                </h3>
                <label style={{ fontSize: '0.84rem', color: '#475569', display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={showCompleted}
                    onChange={(e) => setShowCompleted(e.target.checked)}
                  />
                  Show delivered/cancelled
                </label>
              </div>

              {visibleParcels.length === 0 ? (
                <p style={{ color: '#64748b' }}>No parcels currently need processing.</p>
              ) : (
                <div style={{ display: 'grid', gap: '0.65rem' }}>
                  {visibleParcels.map((parcel) => {
                    const isSelected = parcel._id === selectedParcelId;
                    return (
                      <button
                        key={parcel._id}
                        type="button"
                        onClick={() => {
                          setSelectedParcelId(parcel._id);
                          setError('');
                          setSuccessMsg('');
                        }}
                        style={{
                          textAlign: 'left',
                          width: '100%',
                          padding: '0.85rem 1rem',
                          borderRadius: '10px',
                          border: isSelected ? '2px solid #0284c7' : '1px solid #e2e8f0',
                          backgroundColor: isSelected ? '#f0f9ff' : '#ffffff',
                          cursor: 'pointer',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '0.75rem',
                        }}
                      >
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <span className="tracking-id">{parcel.trackingId}</span>
                            {parcel.serviceType === 'express' && (
                              <span className="express-tag">EXPRESS</span>
                            )}
                          </div>
                          <div style={{ fontSize: '0.86rem', color: '#475569', marginTop: '0.3rem' }}>
                            To <strong>{parcel.destinationCity}</strong> · {parcel.weightKg} kg · ₹{parcel.charge}
                          </div>
                        </div>
                        <span
                          className="status-pill"
                          style={{ backgroundColor: STATUS_COLOR_MAP[parcel.status] || '#64748b' }}
                        >
                          {STATUS_LABELS[parcel.status] || parcel.status}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Step 3: Sequential Status Updater for Selected Parcel */}
            <div className="card" style={{ position: 'sticky', top: '5rem' }}>
              <h3 style={{ marginBottom: '0.75rem' }}>Selected Parcel Action</h3>
              {!selectedParcel ? (
                <p style={{ color: '#64748b' }}>Select a parcel from the list to update its status.</p>
              ) : (
                <>
                  <div style={{ marginBottom: '1rem', paddingBottom: '0.85rem', borderBottom: '1px solid #e2e8f0' }}>
                    <div className="tracking-id" style={{ display: 'inline-block', marginBottom: '0.4rem' }}>
                      {selectedParcel.trackingId}
                    </div>
                    <div style={{ fontSize: '0.9rem', color: '#334155' }}>
                      Destination: <strong>{selectedParcel.destinationCity}</strong> ({selectedParcel.weightKg} kg)
                    </div>
                    {selectedParcel.originHubId && (
                      <div style={{ fontSize: '0.84rem', color: '#64748b', marginTop: '0.2rem' }}>
                        Origin: {selectedParcel.originHubId.name} ({selectedParcel.originHubId.city})
                      </div>
                    )}
                  </div>

                  {/* Sequential 4-Stage Stepper */}
                  <div style={{ display: 'grid', gap: '0.5rem', marginBottom: '1.25rem' }}>
                    {FLOW.map((stage, idx) => {
                      const isDone = selectedFlowIndex >= idx;
                      const isCurrent = selectedFlowIndex === idx;
                      return (
                        <div
                          key={stage}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.6rem',
                            padding: '0.5rem 0.75rem',
                            borderRadius: '8px',
                            backgroundColor: isCurrent ? '#eff6ff' : isDone ? '#f0fdf4' : '#f8fafc',
                            border: isCurrent ? '1px solid #93c5fd' : '1px solid #e2e8f0',
                            fontSize: '0.88rem',
                            fontWeight: isCurrent ? 700 : 500,
                            color: isDone ? '#0f172a' : '#94a3b8',
                          }}
                        >
                          <span>{isDone ? '✓' : idx + 1}</span>
                          <span>{STATUS_LABELS[stage]}</span>
                        </div>
                      );
                    })}
                  </div>

                  {nextAllowedStatus ? (
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ width: '100%' }}
                      disabled={updating}
                      onClick={() => handleAdvanceStatus(selectedParcel)}
                    >
                      {updating
                        ? 'Updating...'
                        : `${STATUS_LABELS[selectedParcel.status]} → ${STATUS_LABELS[nextAllowedStatus]}`}
                    </button>
                  ) : (
                    <div
                      style={{
                        textAlign: 'center',
                        padding: '0.65rem',
                        borderRadius: '8px',
                        backgroundColor: '#f1f5f9',
                        color: '#475569',
                        fontWeight: 600,
                        fontSize: '0.88rem',
                      }}
                    >
                      {selectedParcel.status === 'delivered'
                        ? 'Parcel Delivered — No further updates'
                        : 'Parcel Cancelled — Cannot advance'}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Courier Hubs Section */}
          <div className="card">
            <h3 style={{ marginBottom: '1rem' }}>Courier Hubs (Cache Invalidated on Toggle)</h3>
            <div style={{ display: 'grid', gap: '0.75rem' }}>
              {hubs.map((hub) => (
                <div
                  key={hub._id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '0.75rem',
                    padding: '0.85rem 1rem',
                    border: '1px solid #e2e8f0',
                    borderRadius: '10px',
                    backgroundColor: '#f8fafc',
                  }}
                >
                  <div>
                    <strong>{hub.name}</strong> · {hub.city} ({hub.pincode}){' '}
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
                    className="btn btn-ghost"
                    onClick={() => handleToggleHub(hub._id)}
                  >
                    Toggle Status
                  </button>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default AgentPanel;
