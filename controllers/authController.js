const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/appError');
const { isValidEmail, passwordIssue, isValidPhone } = require('../utils/validators');

const signToken = (user, remember) =>
  jwt.sign({ id: user._id.toString() }, process.env.JWT_SECRET, {
    expiresIn: remember ? '30d' : '1d',
  });

const register = asyncHandler(async (req, res) => {
  const { fullName = '', email = '', phone = '', password = '', confirmPassword = '', acceptTerms } = req.body;

  const name = String(fullName).trim();
  const mail = String(email).trim().toLowerCase();
  const tel = String(phone).trim();

  if (name.length < 2) throw new AppError('Full name must be at least 2 characters');
  if (!isValidEmail(mail)) throw new AppError('Please enter a valid email address');
  if (!isValidPhone(tel)) throw new AppError('Please enter a valid phone number');

  const pwIssue = passwordIssue(password);
  if (pwIssue) throw new AppError(pwIssue);
  if (password !== confirmPassword) throw new AppError('Passwords do not match');
  if (acceptTerms !== true) throw new AppError('You must accept the Terms and Conditions');

  if (await User.exists({ email: mail })) {
    throw new AppError('An account with this email already exists', 409);
  }

  const hashed = await bcrypt.hash(password, 12);
  const user = await User.create({ fullName: name, email: mail, phone: tel, password: hashed });

  res.status(201).json({
    message: 'Registration successful! Please log in.',
    user: user.toSafeObject(),
  });
});

const login = asyncHandler(async (req, res) => {
  const { email = '', password = '', rememberMe = false } = req.body;
  const mail = String(email).trim().toLowerCase();

  if (!isValidEmail(mail) || !password) throw new AppError('Email and password are required');

  const user = await User.findOne({ email: mail }).select('+password');
  const valid = user && (await bcrypt.compare(String(password), user.password));
  if (!valid) throw new AppError('Invalid email or password', 401);

  const token = signToken(user, rememberMe === true);
  res.json({ message: 'Login successful', token, user: user.toSafeObject() });
});

const me = asyncHandler(async (req, res) => {
  res.json({ user: req.user });
});

// JWTs are stateless; the client discards its token. Endpoint kept for API completeness.
const logout = asyncHandler(async (req, res) => {
  res.json({ message: 'Logged out successfully' });
});

module.exports = { register, login, me, logout };
