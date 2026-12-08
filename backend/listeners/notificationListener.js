const parcelEvents = require('../events/parcelEvents');

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

parcelEvents.on('parcel-booked', async ({ trackingId, destinationCity, customerEmail }) => {
  try {
    console.log(
      `[NOTIFY] start | ${new Date().toISOString()} | Sending SMS/email for ${trackingId} to ${customerEmail} (destination: ${destinationCity})`
    );
    await delay(2000);
    console.log(
      `[NOTIFY] done  | ${new Date().toISOString()} | Notification sent for ${trackingId}`
    );
  } catch (err) {
    console.error(`[NOTIFY] error | ${new Date().toISOString()} |`, err.message);
  }
});
