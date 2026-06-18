/**
 * Generates a unique booking ID like BK-20240614-A3F7
 */
function generateBookingId() {
  const date = new Date();
  const datePart = date
    .toISOString()
    .slice(0, 10)
    .replace(/-/g, "");
  const randomPart = Math.random().toString(36).toUpperCase().slice(2, 6);
  return `BK-${datePart}-${randomPart}`;
}

module.exports = { generateBookingId };
