const { getPublicProfile, getUserActivity } = require("../services/userService");

const getProfile = async (req, res, next) => {
  try {
    const profile = await getPublicProfile(req.params.id);
    res.json({
      success: true,
      data: profile,
    });
  } catch (error) {
    next(error);
  }
};

const getActivity = async (req, res, next) => {
  try {
    const activity = await getUserActivity(req.params.id);
    res.json({
      success: true,
      data: activity,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProfile,
  getActivity,
};