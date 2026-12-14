const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const path = require('path');
const nodemailer = require('nodemailer');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const Appointment = require('../models/Appointment');
const Notification = require('../models/Notification');

// Helper to send reschedule notification email to the customer
async function sendRescheduleEmail(appointment, oldDate, oldSlot, newDate, newSlot) {
  const recipient = (appointment.customerEmail || appointment.email || '').trim();
  const emailUser = (process.env.EMAIL_USER || '').trim();
  const emailPass = (process.env.EMAIL_PASS || '').replace(/\s+/g, '');

  if (!recipient || !recipient.includes('@') || !emailUser || !emailPass) {
    return false;
  }

  try {
    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: {
        user: emailUser,
        pass: emailPass,
      },
    });

    const clientName = appointment.customerName || appointment.name || 'Valued Guest';
    const serviceName = appointment.serviceName || appointment.service || 'Salon Ritual';

    await transporter.sendMail({
      from: `"Aurora Atelier" <${emailUser}>`,
      to: recipient,
      subject: `Appointment Rescheduled — ${serviceName} (${newDate})`,
      html: `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #2B1D17; max-width: 600px; border: 1px solid #E5DCD2; border-radius: 10px; padding: 24px;">
          <h2 style="color: #8C4A56; margin-top: 0;">Your Appointment Schedule Was Updated</h2>
          <p>Dear <strong>${clientName}</strong>,</p>
          <p>Our studio team has updated the date and time slot for your upcoming <strong>${serviceName}</strong> appointment.</p>
          <div style="background: #FAF7F4; border: 1px solid #E5DCD2; border-radius: 8px; padding: 16px; margin: 16px 0;">
            <p style="margin: 0 0 8px 0; color: #78655B; text-decoration: line-through;">
              <strong>Previous Slot:</strong> ${oldDate} · ${oldSlot}
            </p>
            <p style="margin: 0; color: #216142; font-size: 15px;">
              <strong>New Confirmed Slot:</strong> ${newDate} · ${newSlot}
            </p>
          </div>
          <p style="font-size: 13px; color: #5A473E;">
            You can also view your updated booking anytime on our website under <strong>My Appointments</strong> using your phone number or email.
          </p>
          <p style="margin-bottom: 0; font-size: 13px; color: #78655B;">Warm regards,<br/>Aurora Atelier Studio</p>
        </div>
      `,
    });

    return true;
  } catch (err) {
    console.warn('Reschedule email failed:', err.message);
    return false;
  }
}

// 1. Check available slots for a given date (User Panel)
router.get('/availability', async (req, res) => {
  try {
    const { date } = req.query;
    const bookings = await Appointment.find({
      date,
      status: { $ne: 'Cancelled' },
      bookingStatus: { $ne: 'Cancelled' },
    });

    const slotCounts = {};
    bookings.forEach((b) => {
      slotCounts[b.timeSlot] = (slotCounts[b.timeSlot] || 0) + 1;
    });

    res.json(slotCounts);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 2. Customer Lookup: Fetch live appointments by Phone, Email, or Booking ID
router.get('/my', async (req, res) => {
  try {
    const q = (req.query.q || req.query.phone || req.query.email || '').trim();
    if (!q) {
      return res.status(400).json({ message: 'Enter your phone number, email, or booking ID.' });
    }

    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const digitsOnly = q.replace(/\D/g, '');

    const orConditions = [
      { customerEmail: { $regex: new RegExp(`^${escaped}$`, 'i') } },
      { email: { $regex: new RegExp(`^${escaped}$`, 'i') } },
      { customerPhone: { $regex: new RegExp(escaped, 'i') } },
      { phone: { $regex: new RegExp(escaped, 'i') } },
      { bookingId: { $regex: new RegExp(`^${escaped}$`, 'i') } },
    ];

    if (digitsOnly.length >= 6) {
      orConditions.push(
        { customerPhone: { $regex: new RegExp(digitsOnly) } },
        { phone: { $regex: new RegExp(digitsOnly) } }
      );
    }

    if (mongoose.Types.ObjectId.isValid(q)) {
      orConditions.push({ _id: q });
    }

    const appointments = await Appointment.find({ $or: orConditions })
      .sort({ createdAt: -1 })
      .lean();

    res.json(appointments);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 3. Book an appointment + Create Live Admin Notification (User Panel)
router.post('/book', async (req, res) => {
  try {
    const { date, timeSlot } = req.body;

    const existingCount = await Appointment.countDocuments({
      date,
      timeSlot,
      status: { $ne: 'Cancelled' },
      bookingStatus: { $ne: 'Cancelled' },
    });

    if (existingCount >= 3) {
      return res.status(400).json({
        message: 'This time slot is full (Max 3 customers per slot). Please choose another slot.',
      });
    }

    const resolvedName = req.body.customerName || req.body.name || 'Guest Client';
    const resolvedPhone = req.body.customerPhone || req.body.phone || req.body.mobile || '';
    const resolvedEmail = req.body.customerEmail || req.body.email || '';
    const serviceLabel = req.body.serviceName || req.body.service || 'Salon Treatment';

    const appointment = new Appointment({
      ...req.body,
      customerName: resolvedName,
      customerPhone: resolvedPhone,
      phone: resolvedPhone,
      customerEmail: resolvedEmail,
      email: resolvedEmail,
    });

    const saved = await appointment.save();

    try {
      await Notification.create({
        type: 'new_booking',
        title: `New Booking · ${resolvedName}`,
        message: `${resolvedName} booked ${serviceLabel} on ${date} at ${timeSlot}${
          resolvedPhone ? ` (${resolvedPhone})` : ''
        }.`,
        targetSection: 'appointments',
        appointmentId: saved._id,
        read: false,
        isRead: false,
      });
    } catch (notifErr) {
      console.warn('Could not create booking notification:', notifErr.message);
    }

    res.status(201).json(saved);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Support POST /api/appointments as well
router.post('/', async (req, res) => {
  req.url = '/book';
  router.handle(req, res);
});

// 4. Get all appointments (Admin Panel)
router.get('/', async (req, res) => {
  try {
    const appointments = await Appointment.find().sort({ createdAt: -1 }).lean();
    res.json(appointments);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 5. Update appointment status + Log Cancellation Notification if cancelled
router.patch('/:id/status', async (req, res) => {
  try {
    const updateFields = {};
    const nextStatus = req.body.status || req.body.bookingStatus;
    if (nextStatus !== undefined) {
      updateFields.status = nextStatus;
      updateFields.bookingStatus = nextStatus;
    }
    if (req.body.paymentStatus !== undefined) {
      updateFields.paymentStatus = req.body.paymentStatus;
    }

    const updated = await Appointment.findByIdAndUpdate(
      req.params.id,
      { $set: updateFields },
      { new: true }
    );

    if (updated && nextStatus === 'Cancelled') {
      try {
        await Notification.create({
          type: 'cancelled_booking',
          title: `Booking Cancelled · ${updated.customerName || 'Client'}`,
          message: `Appointment for ${updated.serviceName || 'Treatment'} on ${updated.date} at ${updated.timeSlot} was cancelled.`,
          targetSection: 'appointments',
          read: false,
          isRead: false,
        });
      } catch (notifErr) {
        console.warn('Could not create cancellation notification:', notifErr.message);
      }
    }

    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// 6. Reschedule appointment date & time slot + Email Customer & Record Change
router.patch('/:id/reschedule', async (req, res) => {
  try {
    const { date, timeSlot } = req.body;
    const existing = await Appointment.findById(req.params.id);

    if (!existing) {
      return res.status(404).json({ message: 'Appointment not found.' });
    }

    const oldDate = existing.date;
    const oldSlot = existing.timeSlot;
    const scheduleChanged = oldDate !== date || oldSlot !== timeSlot;

    const updatePayload = {
      date,
      timeSlot,
    };

    if (scheduleChanged) {
      updatePayload.previousDate = oldDate;
      updatePayload.previousTimeSlot = oldSlot;
      updatePayload.rescheduledByAdmin = true;
      updatePayload.rescheduledAt = new Date();
    }

    const updated = await Appointment.findByIdAndUpdate(
      req.params.id,
      { $set: updatePayload },
      { new: true }
    );

    let emailSent = false;
    if (updated && scheduleChanged) {
      emailSent = await sendRescheduleEmail(updated, oldDate, oldSlot, date, timeSlot);
    }

    res.json({ ...updated.toObject(), emailSent });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// 7. Support generic PATCH/PUT /api/appointments/:id from Admin Panel
async function handleGenericAppointmentUpdate(req, res) {
  try {
    const existing = await Appointment.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ message: 'Appointment not found.' });
    }

    const oldDate = existing.date;
    const oldSlot = existing.timeSlot;
    const nextDate = req.body.date ?? oldDate;
    const nextSlot = req.body.timeSlot ?? oldSlot;
    const scheduleChanged = nextDate !== oldDate || nextSlot !== oldSlot;

    const updatePayload = { ...req.body };

    if (req.body.status && !req.body.bookingStatus) {
      updatePayload.bookingStatus = req.body.status;
    } else if (req.body.bookingStatus && !req.body.status) {
      updatePayload.status = req.body.bookingStatus;
    }

    if (scheduleChanged) {
      updatePayload.previousDate = oldDate;
      updatePayload.previousTimeSlot = oldSlot;
      updatePayload.rescheduledByAdmin = true;
      updatePayload.rescheduledAt = new Date();
    }

    const updated = await Appointment.findByIdAndUpdate(
      req.params.id,
      { $set: updatePayload },
      { new: true }
    );

    let emailSent = false;
    if (updated && scheduleChanged) {
      emailSent = await sendRescheduleEmail(updated, oldDate, oldSlot, nextDate, nextSlot);
    }

    res.json({ ...updated.toObject(), emailSent });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
}

router.patch('/:id', handleGenericAppointmentUpdate);
router.put('/:id', handleGenericAppointmentUpdate);

module.exports = router;