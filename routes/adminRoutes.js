const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const crypto = require('crypto');
const Appointment = require('../models/Appointment');
const Notification = require('../models/Notification');
const SiteSettings = require('../models/SiteSettings');

function hashPassword(password) {
  return crypto.createHash('sha256').update(String(password)).digest('hex');
}

// ==========================================
// 1. ADMIN AUTHENTICATION (First-Time Setup, Login & Password Reset)
// ==========================================

// Check whether an Admin Owner Account already exists in MongoDB
router.get('/auth/status', async (req, res) => {
  try {
    const settings = await SiteSettings.findOne().lean();
    const hasAdmin = Boolean(settings?.adminAccount?.email && settings?.adminAccount?.passwordHash);
    res.json({
      hasAdmin,
      adminEmail: hasAdmin ? settings.adminAccount.email : '',
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// First-time Admin Account Creation (only allowed if no admin exists yet)
router.post('/auth/setup', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const cleanEmail = (email || '').trim().toLowerCase();

    if (!cleanEmail || !cleanEmail.includes('@')) {
      return res.status(400).json({ message: 'Please provide a valid admin email address.' });
    }
    if (!password || String(password).length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long.' });
    }

    let settings = await SiteSettings.findOne();
    if (settings?.adminAccount?.email && settings?.adminAccount?.passwordHash) {
      return res.status(403).json({
        message: 'An admin account is already registered. Please sign in with your existing credentials.',
      });
    }

    const adminAccount = {
      name: (name || 'Studio Owner').trim(),
      email: cleanEmail,
      passwordHash: hashPassword(password),
      createdAt: new Date(),
    };

    if (!settings) {
      settings = await SiteSettings.create({ adminAccount });
    } else {
      settings.set('adminAccount', adminAccount);
      await settings.save();
    }

    res.status(201).json({
      success: true,
      email: adminAccount.email,
      name: adminAccount.name,
    });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Admin Sign In (validates strictly against the saved email & password)
router.post('/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const cleanEmail = (email || '').trim().toLowerCase();

    const settings = await SiteSettings.findOne().lean();
    const admin = settings?.adminAccount;

    if (!admin?.email || !admin?.passwordHash) {
      return res.status(404).json({
        message: 'No admin account configured yet. Please complete first-time setup.',
      });
    }

    if (cleanEmail !== admin.email.toLowerCase()) {
      return res.status(401).json({ message: 'Invalid admin email address.' });
    }

    if (hashPassword(password) !== admin.passwordHash) {
      return res.status(401).json({ message: 'Incorrect password. Please try again.' });
    }

    res.json({
      success: true,
      email: admin.email,
      name: admin.name || 'Studio Owner',
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Forgot Password -> Verify registered email & update to a new password
router.post('/auth/reset-password', async (req, res) => {
  try {
    const { email, newPassword } = req.body;
    const cleanEmail = (email || '').trim().toLowerCase();

    if (!cleanEmail || !cleanEmail.includes('@')) {
      return res.status(400).json({ message: 'Enter your registered admin email address.' });
    }
    if (!newPassword || String(newPassword).length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters long.' });
    }

    const settings = await SiteSettings.findOne();
    const admin = settings?.adminAccount;

    if (!admin?.email) {
      return res.status(404).json({ message: 'No admin account found. Please create an account first.' });
    }

    if (cleanEmail !== admin.email.toLowerCase()) {
      return res.status(401).json({
        message: 'This email does not match the registered studio owner email.',
      });
    }

    settings.set('adminAccount', {
      ...admin,
      passwordHash: hashPassword(newPassword),
      updatedAt: new Date(),
    });
    await settings.save();

    res.json({ success: true, message: 'Password updated successfully.' });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// ==========================================
// 2. DASHBOARD OVERVIEW STATS
// ==========================================
router.get('/dashboard-stats', async (req, res) => {
  try {
    const appointments = await Appointment.find();
    const totalAppointments = appointments.length;
    const pendingBookings = appointments.filter(
      (a) => (a.status || a.bookingStatus) === 'Confirmed'
    ).length;
    const totalRevenue = appointments
      .filter((a) => (a.status || a.bookingStatus) !== 'Cancelled')
      .reduce((sum, a) => sum + (Number(a.advancePaid) || 0), 0);

    // Unique customers by phone number
    const uniqueCustomers = new Set(
      appointments.map((a) => a.customerPhone || a.phone).filter(Boolean)
    ).size;
    const recentActivities = await Appointment.find().sort({ createdAt: -1 }).limit(5);

    res.json({
      totalAppointments,
      totalCustomers: uniqueCustomers,
      totalRevenue,
      pendingBookings,
      recentActivities,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ==========================================
// 3. CUSTOMER MANAGEMENT (Grouped by phone number with booking history)
// ==========================================
router.get('/customers', async (req, res) => {
  try {
    const appointments = await Appointment.find().sort({ createdAt: -1 });
    const customerMap = {};

    appointments.forEach((app) => {
      const phoneKey =
        app.customerPhone || app.phone || app.customerEmail || app.email || String(app._id);
      if (!customerMap[phoneKey]) {
        customerMap[phoneKey] = {
          name: app.customerName || app.name || 'Guest Client',
          phone: app.customerPhone || app.phone || '',
          email: app.customerEmail || app.email || '',
          totalBookings: 0,
          history: [],
        };
      }
      customerMap[phoneKey].totalBookings += 1;
      customerMap[phoneKey].history.push(app);
    });

    res.json(Object.values(customerMap));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ==========================================
// 4. NOTIFICATIONS (Synced across /api/admin/notifications and /api/content/notifications)
// ==========================================
router.get('/notifications', async (req, res) => {
  try {
    const list = await Notification.find().sort({ createdAt: -1, _id: -1 }).limit(100);
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.patch('/notifications/mark-read', async (req, res) => {
  try {
    await Notification.updateMany({}, { $set: { read: true, isRead: true } });
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.patch('/notifications/read-all', async (req, res) => {
  try {
    await Notification.updateMany({}, { $set: { read: true, isRead: true } });
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.patch('/notifications/:id/read', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.json({ success: true, id });
    }
    const updated = await Notification.findByIdAndUpdate(
      id,
      { $set: { read: true, isRead: true } },
      { new: true }
    );
    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.delete('/notifications/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.json({ deleted: true, id });
    }
    res.json(await Notification.findByIdAndDelete(id));
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;