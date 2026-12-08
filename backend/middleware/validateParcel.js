const ALLOWED_SERVICE_TYPES = ['standard', 'express'];

const validateParcel = (req, res, next) => {
  const { originHubId, destinationCity, weightKg, serviceType } = req.body;
  const errors = [];

  if (!originHubId || typeof originHubId !== 'string' || !originHubId.trim()) {
    errors.push('originHubId is required');
  }

  if (!destinationCity || typeof destinationCity !== 'string' || !destinationCity.trim()) {
    errors.push('destinationCity must be a non-empty string');
  }

  if (typeof weightKg !== 'number' || Number.isNaN(weightKg) || weightKg < 0.1 || weightKg > 30) {
    errors.push('weightKg must be a number between 0.1 and 30');
  }

  if (serviceType !== undefined && !ALLOWED_SERVICE_TYPES.includes(serviceType)) {
    errors.push('serviceType must be either standard or express');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: errors.join('; '),
      errors,
    });
  }

  next();
};

module.exports = validateParcel;
