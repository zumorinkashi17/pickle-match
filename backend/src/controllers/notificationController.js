const {
  getUserNotifications,
  markAsRead,
  markAllAsRead,
  getUnreadCount,
} = require("../services/notificationService");

const list = async (req, res, next) => {
  try {
    const result = await getUserNotifications(req.user.id, req.query);
    res.json({
      success: true,
      data: result.notifications,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

const read = async (req, res, next) => {
  try {
    const notification = await markAsRead(req.params.id, req.user.id);
    res.json({
      success: true,
      message: "Notification marked as read",
      data: notification,
    });
  } catch (error) {
    next(error);
  }
};

const readAll = async (req, res, next) => {
  try {
    await markAllAsRead(req.user.id);
    res.json({
      success: true,
      message: "All notifications marked as read",
    });
  } catch (error) {
    next(error);
  }
};

const getCount = async (req, res, next) => {
  try {
    const count = await getUnreadCount(req.user.id);
    res.json({
      success: true,
      data: { unread_count: count },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  list,
  read,
  readAll,
  getCount,
};