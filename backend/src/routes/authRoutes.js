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
  getUser,
} = require("../controllers/authController");
const { registerValidation, loginValidation, updateProfileValidation, changePasswordValidation, verifyEmailValidation, resendCodeValidation } = require("../validator/authValidator");
const { authenticate } = require("../middleware/authMiddleware");
const { validate } = require("../middleware/validationMiddleware");

const router = express.Router();

router.post("/register", registerValidation, validate, register);
router.post("/login", loginValidation, validate, login);
router.post("/verify", verifyEmailValidation, validate, verify);
router.post("/resend-code", resendCodeValidation, validate, resendCode);
router.get("/me", authenticate, getMe);
router.put("/me", authenticate, updateProfileValidation, validate, updateProfile);
router.put("/me/password", authenticate, changePasswordValidation, validate, updatePassword);
router.get("/:id", authenticate, getUser);

module.exports = router;