const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const path = require('path');
const nodemailer = require('nodemailer');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const Service = require('../models/Service');
const Category = require('../models/Category');
const Offer = require('../models/Offer');
const Gallery = require('../models/Gallery');
const Review = require('../models/Review');
const SiteSettings = require('../models/SiteSettings');
const Notification = require('../models/Notification');

function toSlug(text = '') {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// --- CATEGORIES ---
router.get('/categories', async (req, res) => {
  try {
    res.json(await Category.find().sort({ sortOrder: 1, _id: 1 }));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/categories', async (req, res) => {
  try {
    const body = { ...req.body };
    delete body._id;
    delete body.id;
    if (!body.slug && body.name) body.slug = toSlug(body.name);
    const created = await Category.create(body);
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.put('/categories/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const body = { ...req.body };
    delete body._id;
    delete body.id;
    if (!body.slug && body.name) body.slug = toSlug(body.name);

    if (!mongoose.Types.ObjectId.isValid(id)) {
      const created = await Category.create(body);
      return res.status(201).json(created);
    }

    const updated = await Category.findByIdAndUpdate(id, { $set: body }, { new: true });
    if (!updated) {
      const created = await Category.create(body);
      return res.status(201).json(created);
    }
    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.delete('/categories/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.json({ deleted: true, id });
    }
    res.json(await Category.findByIdAndDelete(id));
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// --- SERVICES ---
router.get('/services', async (req, res) => {
  try {
    const filter = req.query.category ? { category: req.query.category } : {};
    res.json(await Service.find(filter));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/services', async (req, res) => {
  try {
    const body = { ...req.body };
    delete body._id;
    delete body.id;
    res.status(201).json(await Service.create(body));
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.put('/services/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const body = { ...req.body };
    delete body._id;
    delete body.id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(201).json(await Service.create(body));
    }
    const updated = await Service.findByIdAndUpdate(id, { $set: body }, { new: true });
    if (!updated) {
      return res.status(201).json(await Service.create(body));
    }
    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.delete('/services/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.json({ deleted: true, id });
    }
    res.json(await Service.findByIdAndDelete(id));
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// --- OFFERS ---
router.get('/offers', async (req, res) => {
  try {
    res.json(await Offer.find().sort({ _id: -1 }));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/offers', async (req, res) => {
  try {
    const body = { ...req.body };
    delete body._id;
    delete body.id;
    const created = await Offer.create(body);
    res.status(201).json(created);
  } catch (err) {
    console.error('POST /offers error:', err);
    res.status(400).json({ message: err.message });
  }
});

router.put('/offers/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const body = { ...req.body };
    delete body._id;
    delete body.id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      const created = await Offer.create(body);
      return res.status(201).json(created);
    }

    const updated = await Offer.findByIdAndUpdate(id, { $set: body }, { new: true });
    if (!updated) {
      const created = await Offer.create(body);
      return res.status(201).json(created);
    }
    res.json(updated);
  } catch (err) {
    console.error('PUT /offers/:id error:', err);
    res.status(400).json({ message: err.message });
  }
});

router.delete('/offers/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.json({ deleted: true, id });
    }
    res.json(await Offer.findByIdAndDelete(id));
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// --- GALLERY ---
router.get('/gallery', async (req, res) => {
  try {
    res.json(await Gallery.find().sort({ _id: -1 }));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/gallery', async (req, res) => {
  try {
    const body = { ...req.body };
    delete body._id;
    delete body.id;
    res.status(201).json(await Gallery.create(body));
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.put('/gallery/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const body = { ...req.body };
    delete body._id;
    delete body.id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      const created = await Gallery.create(body);
      return res.status(201).json(created);
    }

    const updated = await Gallery.findByIdAndUpdate(id, { $set: body }, { new: true });
    if (!updated) {
      const created = await Gallery.create(body);
      return res.status(201).json(created);
    }
    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.delete('/gallery/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.json({ deleted: true, id });
    }
    res.json(await Gallery.findByIdAndDelete(id));
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// --- REVIEWS ---
router.get('/reviews', async (req, res) => {
  try {
    let filter = {};
    if (req.query.approvedOnly === 'true') {
      filter = {
        $or: [
          { status: 'Approved', featuredOnSite: { $ne: false } },
          { isApproved: true, status: { $exists: false } },
        ],
      };
    }
    res.json(await Review.find(filter).sort({ createdAt: -1 }));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/reviews', async (req, res) => {
  try {
    const body = { ...req.body };
    delete body._id;
    delete body.id;

    const text = (body.description || body.comment || '').trim();
    const customerName = (body.customerName || '').trim();
    if (!customerName || !text) {
      return res.status(400).json({ message: 'Name and feedback message are required.' });
    }

    const todayIso = new Date().toISOString().split('T')[0];

    // Customer submissions ALWAYS start as Pending & hidden until Admin approves
    const review = await Review.create({
      customerName,
      serviceName: (body.serviceName || 'Signature Salon Ritual').trim(),
      city: (body.city || 'Chennai').trim(),
      rating: Math.min(5, Math.max(1, Number(body.rating) || 5)),
      comment: text,
      description: text,
      date: body.date || todayIso,
      status: 'Pending',
      isApproved: false,
      featuredOnSite: false,
    });

    try {
      await Notification.create({
        type: 'new_review',
        title: 'New Review · ' + customerName,
        message: customerName + ' submitted a ' + review.rating + '-star review for ' + review.serviceName + ' (awaiting approval).',
        targetSection: 'reviews',
        read: false,
        isRead: false,
      });
    } catch (notifErr) {
      console.warn('Review notification skipped:', notifErr.message);
    }

    res.status(201).json(review);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.patch('/reviews/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const body = { ...req.body };
    delete body._id;
    delete body.id;

    if (body.status === 'Approved') {
      body.isApproved = true;
      if (body.featuredOnSite === undefined) body.featuredOnSite = true;
    } else if (body.status === 'Rejected' || body.status === 'Hidden') {
      body.isApproved = false;
      body.featuredOnSite = false;
    }

    if (!body.comment && body.description) body.comment = body.description;
    if (!body.description && body.comment) body.description = body.comment;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      const existingByLegacyId = await Review.findOne({ legacyId: id });
      if (existingByLegacyId) {
        const updated = await Review.findByIdAndUpdate(
          existingByLegacyId._id,
          { $set: body },
          { new: true }
        );
        return res.json(updated);
      }
      const created = await Review.create({
        ...body,
        legacyId: id,
        customerName: body.customerName || 'Verified Guest',
        rating: body.rating || 5,
        comment: body.comment || body.description || 'Wonderful studio experience.',
      });
      return res.status(201).json(created);
    }

    const updated = await Review.findByIdAndUpdate(id, { $set: body }, { new: true });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.delete('/reviews/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.json({ deleted: true, id });
    }
    res.json(await Review.findByIdAndDelete(id));
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// --- WEBSITE CONTENT & SETTINGS ---
router.get('/settings', async (req, res) => {
  try {
    let settings = await SiteSettings.findOne();
    if (!settings) settings = await SiteSettings.create({});
    res.json(settings);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/settings', async (req, res) => {
  try {
    const settings = await SiteSettings.findOneAndUpdate({}, req.body, {
      new: true,
      upsert: true,
    });
    res.json(settings);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// --- CONTACT INQUIRY EMAIL TO OWNER ---
router.post('/send-inquiry', async (req, res) => {
  try {
    const { fullName, name, phone, email, topic, message } = req.body;
    const customerName = fullName || name;

    if (!customerName || !phone || !email || !message) {
      return res
        .status(400)
        .json({ success: false, message: 'Please fill in all required fields.' });
    }

    const emailUser = (process.env.EMAIL_USER || '').trim();
    const emailPass = (process.env.EMAIL_PASS || '').replace(/\s+/g, '');
    const ownerEmail = (process.env.OWNER_EMAIL || emailUser).trim();

    if (!emailUser || !emailPass) {
      return res.status(500).json({
        success: false,
        message: 'EMAIL_USER or EMAIL_PASS is missing in backend/.env',
      });
    }

    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: {
        user: emailUser,
        pass: emailPass,
      },
    });

    await transporter.verify();

    const safeTopic = topic || 'General Inquiry';
    const formattedMessage = message.replace(/\n/g, '<br/>');

    await transporter.sendMail({
      from: '"Aurora Atelier Website" <' + emailUser + '>',
      to: ownerEmail,
      replyTo: email,
      subject: 'New Studio Inquiry (' + safeTopic + ') — ' + customerName,
      html:
        '<div style="font-family: Arial, sans-serif; line-height: 1.6; color: #2B1D17; max-width: 600px;">' +
        '<h2 style="color: #3D2720;">New Customer Inquiry — Aurora Atelier</h2>' +
        '<p><strong>Name:</strong> ' + customerName + '</p>' +
        '<p><strong>Phone:</strong> ' + phone + '</p>' +
        '<p><strong>Email:</strong> ' + email + '</p>' +
        '<p><strong>Topic:</strong> ' + safeTopic + '</p>' +
        '<hr style="border: none; border-top: 1px solid #E5DCD2; margin: 16px 0;" />' +
        '<p><strong>Message:</strong></p>' +
        '<p style="background: #FAF7F4; padding: 12px; border-radius: 6px;">' +
        formattedMessage +
        '</p>' +
        '</div>',
    });

    try {
      await Notification.create({
        type: 'Inquiry',
        title: 'New Inquiry · ' + customerName,
        message: 'New inquiry from ' + customerName + ' (' + safeTopic + '): ' + phone,
        targetSection: 'dashboard',
        read: false,
        isRead: false,
      });
    } catch (notifErr) {
      console.warn('Notification log skipped:', notifErr.message);
    }

    res.status(200).json({ success: true, message: 'Inquiry sent to the studio owner!' });
  } catch (error) {
    console.error('Error sending inquiry email:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to send inquiry email.',
    });
  }
});

// --- NOTIFICATIONS ---
router.get('/notifications', async (req, res) => {
  try {
    const list = await Notification.find().sort({ createdAt: -1, _id: -1 }).limit(100);
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: err.message });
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