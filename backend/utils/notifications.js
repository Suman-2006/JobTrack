const Notification = require('../models/Notification');

/**
 * Persist a notification safely without breaking the caller workflow on minor errors.
 */
const createNotification = async ({
  userId,
  type = 'system',
  title,
  message,
  link = '',
  metadata = {},
}) => {
  if (!userId || !title || !message) return null;

  try {
    return await Notification.create({
      userId,
      type,
      title,
      message,
      link,
      metadata,
    });
  } catch (error) {
    console.warn(`Notification creation failed: ${error.message}`);
    return null;
  }
};

module.exports = { createNotification };
