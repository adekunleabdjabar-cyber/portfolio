const { validationResult } = require('express-validator');
const mongoose = require('mongoose');
const { fail } = require('../utils/apiResponse');

function validate(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  const errors = result.array().map((e) => ({ field: e.path, message: e.msg }));
  return fail(res, 422, 'Validation failed', errors);
}

function validateObjectId(param = 'id') {
  return (req, res, next) => {
    if (!mongoose.isValidObjectId(req.params[param])) return fail(res, 400, 'Invalid id');
    return next();
  };
}

module.exports = { validate, validateObjectId };
