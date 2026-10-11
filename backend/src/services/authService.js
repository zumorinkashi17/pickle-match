const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { User } = require("../models");
const { AppError } = require("../middleware/errorMiddleware");
const { sendVerificationEmail } = require("./emailService");

const hashPassword = async (password) => {
  return bcrypt.hash(password, 12);
};

const comparePassword = async (password, hash) => {
  return bcrypt.compare(password, hash);
};

const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "1d",
  });
};

const generateVerificationCode = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

const registerUser = async (userData) => {
  const existingUser = await User.findOne({ where: { email: userData.email } });
  if (existingUser) {
    throw new AppError("Email already registered", 409);
  }

  const displayName = userData.display_name || userData.email.split('@')[0];

  const passwordHash = await hashPassword(userData.password);
  const verificationCode = generateVerificationCode();
  const verificationCodeExpires = new Date(Date.now() + 15 * 60 * 1000);

  const user = await User.create({
    display_name: displayName,
    email: userData.email,
    password_hash: passwordHash,
    skill_level: userData.skill_level || null,
    role: "player",
    is_active: false,
    is_verified: false,
    verification_code: verificationCode,
    verification_code_expires: verificationCodeExpires,
  });

  // Send verification email
  try {
    await sendVerificationEmail(user.email, verificationCode);
    console.log(`Verification email sent to ${user.email}`);
  } catch (emailError) {
    console.error("Failed to send verification email:", emailError);
    // Don't fail registration if email fails
  }

  return {
    user: {
      id: user.id,
      display_name: user.display_name,
      email: user.email,
      role: user.role,
      skill_level: user.skill_level,
      is_active: false,
      is_verified: false,
    },
    requires_verification: true,
  };
};

const verifyEmail = async (email, code) => {
  const user = await User.findOne({ where: { email } });
  if (!user) {
    throw new AppError("User not found", 404);
  }

  if (user.is_verified) {
    throw new AppError("Email already verified", 400);
  }

  if (!user.verification_code || !user.verification_code_expires) {
    throw new AppError("No verification code found. Please request a new one.", 400);
  }

  if (user.verification_code !== code) {
    throw new AppError("Invalid verification code", 400);
  }

  if (new Date() > user.verification_code_expires) {
    throw new AppError("Verification code has expired. Please request a new one.", 400);
  }

  user.is_verified = true;
  user.is_active = true;
  user.verification_code = null;
  user.verification_code_expires = null;
  await user.save();

  const token = generateToken(user.id);

  return {
    user: {
      id: user.id,
      display_name: user.display_name,
      email: user.email,
      role: user.role,
      skill_level: user.skill_level,
      is_active: user.is_active,
      is_verified: user.is_verified,
    },
    token,
  };
};

const resendVerificationCode = async (email) => {
  const user = await User.findOne({ where: { email } });
  if (!user) {
    throw new AppError("User not found", 404);
  }

  if (user.is_verified) {
    throw new AppError("Email already verified", 400);
  }

  const verificationCode = generateVerificationCode();
  const verificationCodeExpires = new Date(Date.now() + 15 * 60 * 1000);

  user.verification_code = verificationCode;
  user.verification_code_expires = verificationCodeExpires;
  await user.save();

  // Send verification email
  try {
    await sendVerificationEmail(user.email, verificationCode);
    console.log(`Verification email resent to ${user.email}`);
  } catch (emailError) {
    console.error("Failed to send verification email:", emailError);
    // Don't fail if email fails
  }

  return { message: "Verification code sent successfully" };
};

const loginUser = async (email, password) => {
  const user = await User.findOne({ where: { email } });
  if (!user) {
    throw new AppError("Invalid email or password", 401);
  }

  if (!user.is_active) {
    throw new AppError("Account is deactivated. Please contact support.", 403);
  }

  if (!user.is_verified) {
    throw new AppError("Email not verified. Please check your inbox for the verification code.", 403);
  }

  const isPasswordValid = await comparePassword(password, user.password_hash);
  if (!isPasswordValid) {
    throw new AppError("Invalid email or password", 401);
  }

  const token = generateToken(user.id);

  return {
    user: {
      id: user.id,
      display_name: user.display_name,
      email: user.email,
      role: user.role,
      skill_level: user.skill_level,
      is_active: user.is_active,
      is_verified: user.is_verified,
      profile_image: user.profile_image,
      general_location: user.general_location,
      bio: user.bio,
      preferred_playing_times: user.preferred_playing_times,
    },
    token,
  };
};

const getUserProfile = async (userId) => {
  const user = await User.findByPk(userId, {
    attributes: { exclude: ["password_hash"] },
  });

  if (!user) {
    throw new AppError("User not found", 404);
  }

  return user;
};

const updateUserProfile = async (userId, updateData) => {
  const user = await User.findByPk(userId);
  if (!user) {
    throw new AppError("User not found", 404);
  }

  const allowedFields = [
    "display_name",
    "general_location",
    "skill_level",
    "bio",
    "preferred_playing_times",
    "profile_image",
  ];

  for (const field of allowedFields) {
    if (updateData[field] !== undefined) {
      user[field] = updateData[field];
    }
  }

  await user.save();

  return user;
};

const changePassword = async (userId, currentPassword, newPassword) => {
  const user = await User.findByPk(userId);
  if (!user) {
    throw new AppError("User not found", 404);
  }

  const isPasswordValid = await comparePassword(currentPassword, user.password_hash);
  if (!isPasswordValid) {
    throw new AppError("Current password is incorrect", 401);
  }

  user.password_hash = await hashPassword(newPassword);
  await user.save();

  return { message: "Password changed successfully" };
};

const getPublicProfile = async (userId) => {
  const user = await User.findByPk(userId, {
    attributes: [
      "id",
      "display_name",
      "profile_image",
      "general_location",
      "skill_level",
      "bio",
      "created_at",
    ],
  });

  if (!user) {
    throw new AppError("User not found", 404);
  }

  return user;
};

module.exports = {
  hashPassword,
  comparePassword,
  generateToken,
  generateVerificationCode,
  sendVerificationEmail,
  registerUser,
  verifyEmail,
  resendVerificationCode,
  loginUser,
  getUserProfile,
  updateUserProfile,
  changePassword,
  getPublicProfile,
};