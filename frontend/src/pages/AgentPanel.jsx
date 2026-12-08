import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const AgentPanel = () => {
  const { role } = useAuth();

  if (role !== 'agent') {
    return <Navigate to="/my-parcels" replace />;
  }

  return (
    <div className="container">
      <div className="card">
        <h2>Agent Operations Panel</h2>
        <p style={{ marginTop: '0.75rem', color: '#475569' }}>
          Welcome to the SwiftParcel Delivery Agent Panel. This route is lazy-loaded via{' '}
          <code>React.lazy</code> and <code>Suspense</code>.
        </p>
        <div
          style={{
            marginTop: '1.25rem',
            padding: '1rem',
            border: '1px dashed #94a3b8',
            borderRadius: '8px',
            backgroundColor: '#f8fafc',
          }}
        >
          <h3>Parcel Status Updates</h3>
          <p style={{ marginTop: '0.4rem', color: '#64748b' }}>
            Placeholder for agent parcel status updates (booked → in-transit → out-for-delivery → delivered)
            and hub operational toggles via <code>PATCH /api/v1/parcels/:id/status</code> and{' '}
            <code>PATCH /api/v1/hubs/:id</code>.
          </p>
        </div>
      </div>
    </div>
  );
};

export default AgentPanel;
