import { parcelBus } from './parcelEvents.js';

/**
 * SMS listener — reacts to `parcel:booked`.
 * Simulates a slow SMS gateway with a 2-second delay, WITHOUT blocking the
 * HTTP response: booking returns immediately, this fires in the background.
 * Logs before AND after the delay (screenshot evidence for the report).
 */
export function registerSmsListener() {
  parcelBus.on('parcel:booked', ({ trackingId, customerPhone, destinationCity, charge }) => {
    console.log(`[sms] queued  -> booking confirmation for ${trackingId} (₹${charge} to ${destinationCity})`);

    setTimeout(() => {
      console.log(
        `[sms] sent    -> SMS to ${customerPhone}: "Swift Parcel ${trackingId} to ${destinationCity} booked, charge ₹${charge}. Track it in the app."`
      );
    }, 2000);
  });

  parcelBus.on('parcel:status', ({ trackingId, status, customerPhone }) => {
    setTimeout(() => {
      console.log(`[sms] sent    -> SMS to ${customerPhone}: "Parcel ${trackingId} is now ${status}."`);
    }, 2000);
  });
}
