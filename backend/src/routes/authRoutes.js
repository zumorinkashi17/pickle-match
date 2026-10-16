const express = require("express");
const { body } = require("express-validator");
const {
  register,
  login,
  verify,
  resendCode,
  getMe,
  updateProfile,
  updatePassword,
  uploadAvatar: uploadAvatarHandler,
  getUser,
  forgotPassword,
  resetPassword,
} = require("../controllers/authController");
const { registerValidation, loginValidation, updateProfileValidation, changePasswordValidation, verifyEmailValidation, resendCodeValidation, forgotPasswordValidation, resetPasswordValidation } = require("../validator/authValidator");
const { authenticate } = require("../middleware/authMiddleware");
const { uploadAvatar } = require("../middleware/uploadMiddleware");
const { validate } = require("../middleware/validationMiddleware");

const router = express.Router();

router.post("/register", registerValidation, validate, register);
router.post("/login", loginValidation, validate, login);
router.post("/verify", verifyEmailValidation, validate, verify);
router.post("/resend-code", resendCodeValidation, validate, resendCode);
router.post("/forgot-password", forgotPasswordValidation, validate, forgotPassword);
router.post("/reset-password", resetPasswordValidation, validate, resetPassword);
router.get("/me", authenticate, getMe);
router.put("/me", authenticate, updateProfileValidation, validate, updateProfile);
router.post("/me/avatar", authenticate, uploadAvatar, uploadAvatarHandler);
router.put("/me/password", authenticate, changePasswordValidation, validate, updatePassword);
router.get("/:id", authenticate, getUser);

module.exports = router;