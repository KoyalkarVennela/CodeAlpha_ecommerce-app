const bcrypt = require('bcryptjs');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/appError');
const { isValidPhone, isValidPostal, passwordIssue } = require('../utils/validators');

const getProfile = asyncHandler(async (req, res) => {
  res.json({ user: req.user });
});

const updateProfile = asyncHandler(async (req, res) => {
  const { fullName, phone, address } = req.body;
  const updates = {};

  if (fullName !== undefined) {
    const name = String(fullName).trim();
    if (name.length < 2) throw new AppError('Full name must be at least 2 characters');
    updates.fullName = name;
  }

  if (phone !== undefined) {
    const tel = String(phone).trim();
    if (!isValidPhone(tel)) throw new AppError('Please enter a valid phone number');
    updates.phone = tel;
  }

  if (address !== undefined) {
    const a = address || {};
    const cleaned = {
      street: String(a.street ?? '').trim(),
      city: String(a.city ?? '').trim(),
      state: String(a.state ?? '').trim(),
      postalCode: String(a.postalCode ?? '').trim(),
    };
    if (cleaned.postalCode && !isValidPostal(cleaned.postalCode)) {
      throw new AppError('Please enter a valid postal code');
    }
    updates.address = cleaned;
  }

  const user = Object.keys(updates).length
    ? await User.findByIdAndUpdate(req.user._id, { $set: updates }, { new: true, runValidators: true })
    : req.user;

  res.json({ message: 'Profile updated', user: user.toSafeObject ? user.toSafeObject() : user });
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword, confirmPassword } = req.body;
  if (!currentPassword || !newPassword) throw new AppError('All password fields are required');

  const user = await User.findById(req.user._id).select('+password');
  const matches = await bcrypt.compare(String(currentPassword), user.password);
  if (!matches) throw new AppError('Current password is incorrect');

  const issue = passwordIssue(newPassword);
  if (issue) throw new AppError(issue);
  if (newPassword !== confirmPassword) throw new AppError('New passwords do not match');
  if (newPassword === currentPassword) throw new AppError('New password must be different');

  user.password = await bcrypt.hash(newPassword, 12);
  await user.save();

  res.json({ message: 'Password updated successfully' });
});

module.exports = { getProfile, updateProfile, changePassword };
