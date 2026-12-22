import User from '../models/User.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { generateToken } from '../utils/generateToken.js';
import { logActivity } from '../services/activityService.js';

// @desc    Register a new student account (public registration NEVER allows admin role)
// @route   POST /api/auth/register
// @access  Public
export const register = asyncHandler(async (req, res) => {
  const { name, email, password, department, rollNumber } = req.body;
  const normalizedEmail = email.toLowerCase().trim();
  const normalizedRoll = (rollNumber || '').trim().toUpperCase();

  if (!normalizedRoll || normalizedRoll.length < 2) {
    throw new AppError('Roll number is required (at least 2 characters).', 400);
  }

  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw new AppError('An account with this email address already exists.', 409);
  }

  const existingRoll = await User.findOne({ rollNumber: normalizedRoll });
  if (existingRoll) {
    throw new AppError('An account with this roll number already exists.', 409);
  }

  // Strictly hardcode role to 'student' to prevent privilege escalation
  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password,
    role: 'student',
    department: department?.trim() || 'CSE Data Science',
    rollNumber: normalizedRoll,
  });

  const token = generateToken(user._id, user.role);

  await logActivity({
    actor: user._id,
    action: 'USER_REGISTERED',
    details: `${user.name} registered a new student account`,
  });

  res.status(201).json({
    success: true,
    message: 'Registration successful! Welcome to CampusConnect.',
    token,
    user: user.toSafeObject(),
  });
});

// @desc    Login student or admin
// @route   POST /api/auth/login
// @access  Public
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
  if (!user) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (!user.isActive) {
    throw new AppError('Your account has been deactivated. Contact an administrator.', 403);
  }

  const isMatch = await user.matchPassword(password);
  if (!isMatch) {
    throw new AppError('Invalid email or password.', 401);
  }

  const token = generateToken(user._id, user.role);

  res.status(200).json({
    success: true,
    message: `Welcome back, ${user.name}!`,
    token,
    user: user.toSafeObject(),
  });
});

// @desc    Logout user (stateless JWT acknowledgement)
// @route   POST /api/auth/logout
// @access  Public / Private
export const logout = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
});

// @desc    Get currently logged-in user
// @route   GET /api/auth/me
// @access  Private
export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user.toSafeObject(),
  });
});

// @desc    Update own profile (name, department, rollNumber, profileImage only)
// @route   PUT /api/auth/profile
// @access  Private
export const updateProfile = asyncHandler(async (req, res) => {
  const { name, department, rollNumber, profileImage } = req.body;

  const user = await User.findById(req.user._id);
  if (!user) {
    throw new AppError('User account not found.', 404);
  }

  if (name !== undefined) user.name = name.trim();
  if (department !== undefined) user.department = department.trim();
  if (rollNumber !== undefined) {
    const normalizedRoll = rollNumber.trim().toUpperCase();
    if (normalizedRoll && normalizedRoll !== user.rollNumber) {
      const existingRoll = await User.findOne({
        rollNumber: normalizedRoll,
        _id: { $ne: user._id },
      });
      if (existingRoll) {
        throw new AppError('Another account already uses this roll number.', 409);
      }
    }
    user.rollNumber = normalizedRoll;
  }
  if (profileImage !== undefined) user.profileImage = profileImage.trim();

  await user.save();

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully.',
    user: user.toSafeObject(),
  });
});

// @desc    Change own password
// @route   PUT /api/auth/change-password
// @access  Private
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+password');
  if (!user) {
    throw new AppError('User account not found.', 404);
  }

  const isMatch = await user.matchPassword(currentPassword);
  if (!isMatch) {
    throw new AppError('Your current password is incorrect.', 401);
  }

  user.password = newPassword;
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Password changed successfully.',
  });
});
