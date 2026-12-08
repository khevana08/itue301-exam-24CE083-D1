const STATUS_COLOR_MAP = {
  booked: '#2563eb',
  'in-transit': '#ea580c',
  'out-for-delivery': '#9333ea',
  delivered: '#16a34a',
  cancelled: '#64748b',
};

const FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

const ParcelCard = ({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
}) => {
  const badgeColor = STATUS_COLOR_MAP[status] || '#64748b';
  const stepIndex = FLOW.indexOf(status);

  return (
    <div className="parcel-card" style={{ borderTop: `4px solid ${badgeColor}` }}>
      <div className="parcel-card-header">
        <span className="tracking-id">{trackingId}</span>
        <div className="badge-row">
          {serviceType === 'express' && <span className="express-tag">EXPRESS</span>}
          <span className="status-pill" style={{ backgroundColor: badgeColor }}>
            {status}
          </span>
        </div>
      </div>

      <div className="parcel-meta">
        <div>
          <span className="meta-item-label">Destination</span>
          <span className="meta-item-value">{destinationCity}</span>
        </div>
        <div>
          <span className="meta-item-label">Weight</span>
          <span className="meta-item-value">{weightKg} kg</span>
        </div>
        <div>
          <span className="meta-item-label">Service</span>
          <span className="meta-item-value" style={{ textTransform: 'capitalize' }}>
            {serviceType}
          </span>
        </div>
        <div>
          <span className="meta-item-label">Charge</span>
          <span className="meta-item-value" style={{ color: '#0284c7', fontSize: '1.05rem' }}>
            ₹{charge}
          </span>
        </div>
      </div>

      {status !== 'cancelled' && (
        <div className="progress-track" title={`Stage: ${status}`}>
          {FLOW.map((stage, idx) => (
            <div
              key={stage}
              className="progress-step"
              style={{
                backgroundColor: stepIndex >= idx ? badgeColor : '#e2e8f0',
              }}
            />
          ))}
        </div>
      )}

      {status === 'booked' && (
        <button
          type="button"
          className="btn btn-danger"
          style={{ width: '100%', marginTop: '0.15rem' }}
          onClick={() => onCancel(trackingId)}
        >
          Cancel Booking
        </button>
      )}
    </div>
  );
};

export default ParcelCard;
