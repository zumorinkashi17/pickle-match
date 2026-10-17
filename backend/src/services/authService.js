const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const path = require("path");
const fs = require("fs");
const { User } = require("../models");
const { AppError } = require("../middleware/errorMiddleware");
const { sendVerificationEmail, sendPasswordResetEmail } = require("./emailService");
const { notifyAdmins } = require("./notificationService");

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

  try {
    await notifyAdmins(
      "New User Registered",
      `${displayName} (${user.email}) just signed up.`
    );
  } catch (notificationError) {
    console.error("Failed to notify admins of new user:", notificationError);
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

  if (!user.verification_code) {
    throw new AppError("No verification code found. Please request a new one.", 400);
  }

  if (user.verification_code !== code) {
    throw new AppError("Invalid verification code", 400);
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
      profile_image: user.profile_image,
      general_location: user.general_location,
      bio: user.bio,
      preferred_playing_times: user.preferred_playing_times,
      created_at: user.created_at,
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
      created_at: user.created_at,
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

const removeLocalUpload = (imageUrl) => {
  if (imageUrl && imageUrl.startsWith("/uploads/")) {
    const filePath = path.join(__dirname, "../../uploads", path.basename(imageUrl));
    fs.promises.unlink(filePath).catch(() => {});
  }
};

const updateUserAvatar = async (userId, imageUrl) => {
  const user = await User.findByPk(userId);
  if (!user) {
    throw new AppError("User not found", 404);
  }

  const previousImage = user.profile_image;
  user.profile_image = imageUrl;
  await user.save();

  if (previousImage && previousImage !== imageUrl) {
    removeLocalUpload(previousImage);
  }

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

const requestPasswordReset = async (email) => {
  const user = await User.findOne({ where: { email } });
  if (!user) {
    // Don't reveal if email exists for security
    return { message: "If the email exists, a password reset link has been sent" };
  }

  const { v4: uuidv4 } = require("uuid");
  const resetToken = uuidv4();
  const resetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

  user.reset_password_token = resetToken;
  user.reset_password_expires = resetExpires;
  await user.save();

  const resetLink = `${process.env.CLIENT_URL || "http://localhost:5173"}/reset-password?token=${resetToken}`;

  try {
    await sendPasswordResetEmail(user.email, resetLink);
    console.log(`Password reset email sent to ${user.email}`);
  } catch (emailError) {
    console.error("Failed to send password reset email:", emailError);
  }

  return { message: "If the email exists, a password reset link has been sent" };
};

const resetPassword = async (token, newPassword) => {
  const user = await User.findOne({
    where: {
      reset_password_token: token,
      reset_password_expires: { [require("sequelize").Op.gt]: new Date() },
    },
  });

  if (!user) {
    throw new AppError("Invalid or expired reset token", 400);
  }

  user.password_hash = await hashPassword(newPassword);
  user.reset_password_token = null;
  user.reset_password_expires = null;
  await user.save();

  return { message: "Password has been reset successfully" };
};

module.exports = {
  hashPassword,
  comparePassword,
  generateToken,
  generateVerificationCode,
  sendVerificationEmail,
  sendPasswordResetEmail,
  registerUser,
  verifyEmail,
  resendVerificationCode,
  loginUser,
  getUserProfile,
  updateUserProfile,
  updateUserAvatar,
  changePassword,
  getPublicProfile,
  requestPasswordReset,
  resetPassword,
};