const { body, param } = require("express-validator");

const joinRequestValidation = [
  param("sessionId").isUUID().withMessage("Invalid session ID"),
];

const approveRejectValidation = [
  param("id").isUUID().withMessage("Invalid join request ID"),
];

const cancelRequestValidation = [
  param("id").isUUID().withMessage("Invalid join request ID"),
];

module.exports = {
  joinRequestValidation,
  approveRejectValidation,
  cancelRequestValidation,
};