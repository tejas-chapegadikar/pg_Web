const mongoose = require('mongoose');

/**
 * Site-wide settings, changed from the admin panel. There is only ever one document (key: 'platform').
 */
const platformSettingSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'platform', unique: true, immutable: true },
    // public: the full app · maintenance: "back soon" page
    mode: {
      type: String,
      enum: ['public', 'maintenance'],
      default: 'public',
    },
    // Cities the team works in; offered in the admin property form
    cities: { type: [String], default: ['jorhat'] },
    // Which property types students can see in the app
    propertyTypes: {
      pg: { type: Boolean, default: true },
      flat: { type: Boolean, default: true },
    },
    // A short line shown on the welcome page; blank hides it
    announcement: { type: String, trim: true, maxlength: 200, default: '' },
    maintenanceMessage: { type: String, trim: true, maxlength: 300, default: '' },
    // When on, listings added by brokers wait for admin approval before students can see them
    requireApproval: { type: Boolean, default: false },
    updatedBy: { type: String },
  },
  { timestamps: true }
);

platformSettingSchema.statics.get = async function () {
  const settings =
    (await this.findOne({ key: 'platform' })) ||
    (await this.findOneAndUpdate({ key: 'platform' }, { $setOnInsert: { key: 'platform' } }, { upsert: true, returnDocument: 'after' }));
  // Saved before the waitlist was removed: that mode no longer exists, the site is simply open
  if (settings.mode === 'waitlist') settings.mode = 'public';
  return settings;
};

module.exports = mongoose.model('PlatformSetting', platformSettingSchema);
