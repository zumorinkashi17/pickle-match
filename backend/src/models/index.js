const User = require("./User");
const Session = require("./Session");
const SessionParticipant = require("./SessionParticipant");
const Notification = require("./Notification");
const Review = require("./Review");
const Report = require("./Report");
const PickleballCourt = require("./PickleballCourt");

User.hasMany(Session, { foreignKey: "organizer_id", as: "organizedSessions" });
Session.belongsTo(User, { foreignKey: "organizer_id", as: "organizer" });

Session.hasMany(SessionParticipant, { foreignKey: "session_id", as: "participants" });
SessionParticipant.belongsTo(Session, { foreignKey: "session_id", as: "session" });

User.hasMany(SessionParticipant, { foreignKey: "user_id", as: "sessionParticipations" });
SessionParticipant.belongsTo(User, { foreignKey: "user_id", as: "user" });

User.hasMany(SessionParticipant, { foreignKey: "reviewed_by", as: "reviewedParticipants" });
SessionParticipant.belongsTo(User, { foreignKey: "reviewed_by", as: "reviewer" });

User.hasMany(Notification, { foreignKey: "user_id", as: "notifications" });
Notification.belongsTo(User, { foreignKey: "user_id", as: "user" });

Session.hasMany(Review, { foreignKey: "session_id", as: "reviews" });
Review.belongsTo(Session, { foreignKey: "session_id", as: "session" });

User.hasMany(Review, { foreignKey: "reviewer_id", as: "givenReviews" });
Review.belongsTo(User, { foreignKey: "reviewer_id", as: "reviewer" });

User.hasMany(Review, { foreignKey: "reviewed_user_id", as: "receivedReviews" });
Review.belongsTo(User, { foreignKey: "reviewed_user_id", as: "reviewedUser" });

User.hasMany(Report, { foreignKey: "reporter_id", as: "filedReports" });
Report.belongsTo(User, { foreignKey: "reporter_id", as: "reporter" });

User.hasMany(Report, { foreignKey: "reported_user_id", as: "reportsAgainst" });
Report.belongsTo(User, { foreignKey: "reported_user_id", as: "reportedUser" });

Session.hasMany(Report, { foreignKey: "session_id", as: "reports" });
Report.belongsTo(Session, { foreignKey: "session_id", as: "session" });

User.hasMany(PickleballCourt, { foreignKey: "submitted_by", as: "submittedCourts" });
PickleballCourt.belongsTo(User, { foreignKey: "submitted_by", as: "submitter" });

Session.belongsTo(PickleballCourt, { foreignKey: "court_id", as: "court" });
PickleballCourt.hasMany(Session, { foreignKey: "court_id", as: "sessions" });

module.exports = {
  User,
  Session,
  SessionParticipant,
  Notification,
  Review,
  Report,
  PickleballCourt,
};