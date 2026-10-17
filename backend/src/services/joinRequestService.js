const { Session, SessionParticipant, User, Notification, PickleballCourt } = require("../models");
const { Op } = require("sequelize");
const { AppError } = require("../middleware/errorMiddleware");
const { notifyJoinRequest, notifyRequestApproved, notifyRequestRejected, notifyParticipantWithdrew, notifyJoinRequestCancelled } = require("./notificationService");

const mapVenue = (court) =>
  court
    ? {
        id: court.id,
        venue_name: court.name,
        address: court.address,
        city_or_area: court.city || court.address || "",
      }
    : null;

const mapParticipatedSession = (participation) => {
  const session = participation.session;
  const confirmedParticipants = session.participants.filter((p) => p.status === "approved");

  return {
    ...session.toJSON(),
    venue: mapVenue(session.court),
    confirmed_count: confirmedParticipants.length,
    open_slots: session.max_players - confirmedParticipants.length,
    participation_status: participation.status,
    requested_at: participation.requested_at,
  };
};

const requestToJoin = async (sessionId, userId) => {
  const session = await Session.findByPk(sessionId, {
    include: [
      {
        model: SessionParticipant,
        as: "participants",
        where: { status: "approved" },
        required: false,
      },
    ],
  });

  if (!session) {
    throw new AppError("Session not found", 404);
  }

  if (session.status !== "published" && session.status !== "full") {
    throw new AppError("This session is not accepting join requests", 400);
  }

  const isOrganizer = session.organizer_id === userId;

  const existingParticipation = await SessionParticipant.findOne({
    where: { session_id: sessionId, user_id: userId },
  });

  if (isOrganizer) {
    if (existingParticipation?.status === "approved") {
      throw new AppError("You are already a participant in this session", 409);
    }

    const confirmedCount = session.participants.length;
    if (confirmedCount >= session.max_players) {
      throw new AppError("Session is full", 400);
    }

    let participation;
    if (existingParticipation) {
      existingParticipation.status = "approved";
      existingParticipation.requested_at = new Date();
      existingParticipation.reviewed_by = userId;
      existingParticipation.reviewed_at = new Date();
      existingParticipation.cancelled_at = null;
      await existingParticipation.save();
      participation = existingParticipation;
    } else {
      participation = await SessionParticipant.create({
        session_id: sessionId,
        user_id: userId,
        status: "approved",
        reviewed_by: userId,
        reviewed_at: new Date(),
      });
    }

    if (confirmedCount + 1 >= session.max_players) {
      session.status = "full";
      await session.save();
    }

    return participation;
  }

  if (existingParticipation) {
    if (existingParticipation.status === "pending") {
      throw new AppError("You already have a pending request for this session", 409);
    }
    if (existingParticipation.status === "approved") {
      throw new AppError("You are already a participant in this session", 409);
    }
    if (existingParticipation.status === "rejected") {
      existingParticipation.status = "pending";
      existingParticipation.requested_at = new Date();
      existingParticipation.reviewed_by = null;
      existingParticipation.reviewed_at = null;
      await existingParticipation.save();
      await notifyJoinRequest(sessionId, userId);
      return existingParticipation;
    }
    if (existingParticipation.status === "cancelled") {
      existingParticipation.status = "pending";
      existingParticipation.requested_at = new Date();
      existingParticipation.cancelled_at = null;
      await existingParticipation.save();
      await notifyJoinRequest(sessionId, userId);
      return existingParticipation;
    }
  }

  const confirmedCount = session.participants.length;
  if (confirmedCount >= session.max_players) {
    throw new AppError("Session is full", 400);
  }

  const participation = await SessionParticipant.create({
    session_id: sessionId,
    user_id: userId,
    status: "pending",
  });

  if (confirmedCount + 1 >= session.max_players) {
    session.status = "full";
    await session.save();
  }

  await notifyJoinRequest(sessionId, userId);

  return participation;
};

const getJoinRequests = async (sessionId, organizerId) => {
  const session = await Session.findByPk(sessionId);
  if (!session) {
    throw new AppError("Session not found", 404);
  }

  if (session.organizer_id !== organizerId) {
    throw new AppError("You are not authorized to view join requests for this session", 403);
  }

  const requests = await SessionParticipant.findAll({
    where: { session_id: sessionId, status: "pending" },
    include: [
      {
        model: User,
        as: "user",
        attributes: ["id", "display_name", "profile_image", "skill_level", "general_location"],
      },
    ],
    order: [["requested_at", "asc"]],
  });

  return requests;
};

const approveRequest = async (requestId, organizerId) => {
  const request = await SessionParticipant.findByPk(requestId, {
    include: [
      {
        model: Session,
        as: "session",
        include: [
          {
            model: SessionParticipant,
            as: "participants",
            where: { status: "approved" },
            required: false,
          },
        ],
      },
      {
        model: User,
        as: "user",
        attributes: ["id", "display_name"],
      },
    ],
  });

  if (!request) {
    throw new AppError("Join request not found", 404);
  }

  if (request.session.organizer_id !== organizerId) {
    throw new AppError("You are not authorized to approve this request", 403);
  }

  if (request.status !== "pending") {
    throw new AppError("This request has already been processed", 400);
  }

  const confirmedCount = request.session.participants.length;
  if (confirmedCount >= request.session.max_players) {
    throw new AppError("Session is full. Cannot approve more participants.", 400);
  }

  request.status = "approved";
  request.reviewed_by = organizerId;
  request.reviewed_at = new Date();
  await request.save();

  if (confirmedCount + 1 >= request.session.max_players) {
    request.session.status = "full";
    await request.session.save();
  }

  await notifyRequestApproved(request.session_id, request.user_id);

  return request;
};

const rejectRequest = async (requestId, organizerId) => {
  const request = await SessionParticipant.findByPk(requestId, {
    include: [
      {
        model: Session,
        as: "session",
      },
      {
        model: User,
        as: "user",
        attributes: ["id", "display_name"],
      },
    ],
  });

  if (!request) {
    throw new AppError("Join request not found", 404);
  }

  if (request.session.organizer_id !== organizerId) {
    throw new AppError("You are not authorized to reject this request", 403);
  }

  if (request.status !== "pending") {
    throw new AppError("This request has already been processed", 400);
  }

  request.status = "rejected";
  request.reviewed_by = organizerId;
  request.reviewed_at = new Date();
  await request.save();

  await notifyRequestRejected(request.session_id, request.user_id);

  return request;
};

const attachPaymentProof = async (requestId, userId, proofUrl) => {
  const request = await SessionParticipant.findByPk(requestId, {
    include: [{ model: Session, as: "session" }],
  });

  if (!request) {
    throw new AppError("Join request not found", 404);
  }

  if (request.user_id !== userId) {
    throw new AppError("You are not authorized to update this request", 403);
  }

  if (request.status !== "pending" && request.status !== "waitlisted") {
    throw new AppError("Proof of payment can only be uploaded while your request is pending", 400);
  }

  request.payment_proof_image = proofUrl;
  await request.save();

  return request;
};

const cancelRequest = async (requestId, userId) => {
  const request = await SessionParticipant.findByPk(requestId, {
    include: [
      {
        model: Session,
        as: "session",
        include: [
          {
            model: SessionParticipant,
            as: "participants",
            where: { status: "approved" },
            required: false,
          },
        ],
      },
    ],
  });

  if (!request) {
    throw new AppError("Join request not found", 404);
  }

  if (request.user_id !== userId) {
    throw new AppError("You are not authorized to cancel this request", 403);
  }

  if (request.status === "approved") {
    request.status = "cancelled";
    request.cancelled_at = new Date();
    await request.save();

    if (request.session.status === "full") {
      request.session.status = "published";
      await request.session.save();
    }

    await notifyParticipantWithdrew(request.session_id, userId);
  } else if (request.status === "pending") {
    request.status = "cancelled";
    request.cancelled_at = new Date();
    await request.save();

    await notifyJoinRequestCancelled(request.session_id, userId);
  } else {
    throw new AppError("Cannot cancel this request", 400);
  }

  return request;
};

const getUserParticipationRequests = async (userId) => {
  const requests = await SessionParticipant.findAll({
    where: { user_id: userId },
    include: [
      {
        model: Session,
        as: "session",
        include: [
          {
            model: User,
            as: "organizer",
            attributes: ["id", "display_name", "profile_image"],
          },
        ],
      },
    ],
    order: [["requested_at", "desc"]],
  });

  return requests;
};

const getUserUpcomingSessions = async (userId) => {
  const now = new Date();
  const today = now.toISOString().split("T")[0];

  const participations = await SessionParticipant.findAll({
    where: { user_id: userId, status: "approved" },
    include: [
      {
        model: Session,
        as: "session",
        where: {
          [Op.or]: [
            { session_date: { [Op.gt]: today } },
            {
              [Op.and]: [
                { session_date: today },
                { end_time: { [Op.gte]: now.toTimeString().slice(0, 5) } },
              ],
            },
          ],
          status: { [Op.in]: ["published", "full"] },
        },
        include: [
          {
            model: User,
            as: "organizer",
            attributes: ["id", "display_name", "profile_image"],
          },
          { model: PickleballCourt, as: "court" },
          {
            model: SessionParticipant,
            as: "participants",
            attributes: ["id", "status"],
          },
        ],
      },
    ],
    order: [[{ model: Session, as: "session" }, "session_date", "asc"]],
  });

  return participations.map(mapParticipatedSession);
};

const getUserPastSessions = async (userId) => {
  const now = new Date();
  const today = now.toISOString().split("T")[0];

  const participations = await SessionParticipant.findAll({
    where: { user_id: userId, status: "approved" },
    include: [
      {
        model: Session,
        as: "session",
        where: {
          [Op.or]: [
            { session_date: { [Op.lt]: today } },
            {
              [Op.and]: [
                { session_date: today },
                { end_time: { [Op.lt]: now.toTimeString().slice(0, 5) } },
              ],
            },
            { status: "completed" },
            { status: "cancelled" },
          ],
        },
        include: [
          {
            model: User,
            as: "organizer",
            attributes: ["id", "display_name", "profile_image"],
          },
          { model: PickleballCourt, as: "court" },
          {
            model: SessionParticipant,
            as: "participants",
            attributes: ["id", "status"],
          },
        ],
      },
    ],
    order: [[{ model: Session, as: "session" }, "session_date", "desc"]],
  });

  return participations.map(mapParticipatedSession);
};

module.exports = {
  requestToJoin,
  getJoinRequests,
  approveRequest,
  rejectRequest,
  attachPaymentProof,
  cancelRequest,
  getUserParticipationRequests,
  getUserUpcomingSessions,
  getUserPastSessions,
};