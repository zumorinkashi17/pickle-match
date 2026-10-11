const { Notification, Session, SessionParticipant, User } = require("../models");

const createNotification = async (userId, title, message, relatedSessionId = null) => {
  return Notification.create({
    user_id: userId,
    title,
    message,
    related_session_id: relatedSessionId,
  });
};

const createBulkNotifications = async (notifications) => {
  return Notification.bulkCreate(notifications);
};

const getUserNotifications = async (userId, filters = {}) => {
  const { page = 1, limit = 20, is_read } = filters;
  const offset = (page - 1) * limit;

  const where = { user_id: userId };
  if (is_read !== undefined) where.is_read = is_read === "true";

  const { count, rows } = await Notification.findAndCountAll({
    where,
    limit: parseInt(limit),
    offset: parseInt(offset),
    order: [["created_at", "DESC"]],
  });

  return {
    notifications: rows,
    pagination: {
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(count / limit),
    },
  };
};

const markAsRead = async (notificationId, userId) => {
  const notification = await Notification.findOne({
    where: { id: notificationId, user_id: userId },
  });

  if (!notification) {
    throw new Error("Notification not found");
  }

  notification.is_read = true;
  notification.read_at = new Date();
  await notification.save();

  return notification;
};

const markAllAsRead = async (userId) => {
  return Notification.update(
    { is_read: true, read_at: new Date() },
    { where: { user_id: userId, is_read: false } }
  );
};

const getUnreadCount = async (userId) => {
  return Notification.count({
    where: { user_id: userId, is_read: false },
  });
};

const notifySessionCreated = async (sessionId) => {
  const session = await Session.findByPk(sessionId, {
    include: [
      {
        model: Venue,
        as: "venue",
        attributes: ["venue_name", "city_or_area"],
      },
    ],
  });

  if (!session) return;

  const users = await User.findAll({
    where: {
      is_active: true,
      id: { [require("sequelize").Op.ne]: session.organizer_id },
    },
    attributes: ["id"],
  });

  const notifications = users.map((user) => ({
    user_id: user.id,
    title: "New Pickleball Session",
    message: `New session "${session.session_title}" at ${session.venue.venue_name} on ${session.session_date}`,
    related_session_id: sessionId,
  }));

  await createBulkNotifications(notifications);
};

const notifyJoinRequest = async (sessionId, participantId) => {
  const session = await Session.findByPk(sessionId, {
    include: [
      {
        model: User,
        as: "organizer",
        attributes: ["id", "display_name"],
      },
      {
        model: SessionParticipant,
        as: "participants",
        where: { user_id: participantId },
        required: true,
        include: [
          {
            model: User,
            as: "user",
            attributes: ["id", "display_name"],
          },
        ],
      },
    ],
  });

  if (!session || !session.participants.length) return;

  const participant = session.participants[0].user;

  await createNotification(
    session.organizer_id,
    "New Join Request",
    `${participant.display_name} requested to join "${session.session_title}"`,
    sessionId
  );
};

const notifyRequestApproved = async (sessionId, participantId) => {
  const session = await Session.findByPk(sessionId, {
    include: [
      {
        model: SessionParticipant,
        as: "participants",
        where: { user_id: participantId, status: "approved" },
        required: true,
        include: [
          {
            model: User,
            as: "user",
            attributes: ["id", "display_name"],
          },
        ],
      },
    ],
  });

  if (!session || !session.participants.length) return;

  const participant = session.participants[0].user;

  await createNotification(
    participant.id,
    "Request Approved",
    `Your request to join "${session.session_title}" has been approved!`,
    sessionId
  );
};

const notifyRequestRejected = async (sessionId, participantId) => {
  const session = await Session.findByPk(sessionId);

  if (!session) return;

  await createNotification(
    participantId,
    "Request Declined",
    `Your request to join "${session.session_title}" was declined.`,
    sessionId
  );
};

const notifySessionCancelled = async (sessionId, reason) => {
  const session = await Session.findByPk(sessionId, {
    include: [
      {
        model: SessionParticipant,
        as: "participants",
        where: { status: "approved" },
        required: false,
        include: [
          {
            model: User,
            as: "user",
            attributes: ["id"],
          },
        ],
      },
    ],
  });

  if (!session) return;

  for (const participant of session.participants) {
    if (participant.user_id !== session.organizer_id) {
      await createNotification(
        participant.user_id,
        "Session Cancelled",
        `The session "${session.session_title}" scheduled for ${session.session_date} has been cancelled.${reason ? ` Reason: ${reason}` : ""}`,
        sessionId
      );
    }
  }
};

const notifySessionUpdated = async (sessionId, changes) => {
  const session = await Session.findByPk(sessionId, {
    include: [
      {
        model: SessionParticipant,
        as: "participants",
        where: { status: "approved" },
        required: false,
        include: [
          {
            model: User,
            as: "user",
            attributes: ["id"],
          },
        ],
      },
    ],
  });

  if (!session) return;

  const changeMessages = [];
  if (changes.session_date) changeMessages.push(`date changed to ${changes.session_date}`);
  if (changes.start_time) changeMessages.push(`start time changed to ${changes.start_time}`);
  if (changes.end_time) changeMessages.push(`end time changed to ${changes.end_time}`);
  if (changes.venue_id) changeMessages.push("venue changed");
  if (changes.session_title) changeMessages.push(`title changed to "${changes.session_title}"`);

  if (changeMessages.length === 0) return;

  for (const participant of session.participants) {
    if (participant.user_id !== session.organizer_id) {
      await createNotification(
        participant.user_id,
        "Session Updated",
        `The session "${session.session_title}" has been updated: ${changeMessages.join(", ")}`,
        sessionId
      );
    }
  }
};

const notifyParticipantWithdrew = async (sessionId, participantId) => {
  const session = await Session.findByPk(sessionId, {
    include: [
      {
        model: SessionParticipant,
        as: "participants",
        where: { user_id: participantId },
        required: true,
        include: [
          {
            model: User,
            as: "user",
            attributes: ["id", "display_name"],
          },
        ],
      },
    ],
  });

  if (!session || !session.participants.length) return;

  const participant = session.participants[0].user;

  await createNotification(
    session.organizer_id,
    "Participant Withdrew",
    `${participant.display_name} withdrew from "${session.session_title}"`,
    sessionId
  );
};

module.exports = {
  createNotification,
  createBulkNotifications,
  getUserNotifications,
  markAsRead,
  markAllAsRead,
  getUnreadCount,
  notifySessionCreated,
  notifyJoinRequest,
  notifyRequestApproved,
  notifyRequestRejected,
  notifySessionCancelled,
  notifySessionUpdated,
  notifyParticipantWithdrew,
};