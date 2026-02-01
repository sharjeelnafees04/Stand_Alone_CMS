const mongoose = require('mongoose');
const crypto = require('crypto');

const elementSchema = new mongoose.Schema({
  cms_id: { type: String, required: true, unique: true },
  tag_name: { type: String, required: true },
  text_content: { type: String, default: '' },
  image_src: { type: String, default: null },
  attributes: { type: Map, of: String },
  inline_styles: { type: String, default: '' },
  dom_order: { type: Number, required: true },
  xpath: { type: String, default: '' } // XPath for exact DOM targeting
}, { _id: false });

const pageSchema = new mongoose.Schema({
  page_url: { type: String, required: true },
  elements: [elementSchema],
  modified_html: { type: String, default: null },
  crawled_at: { type: Date, default: Date.now },
  status: { type: String, enum: ['success', 'failed'], default: 'success' },
  error_message: { type: String, default: null }
});

const websiteSchema = new mongoose.Schema({
  website_url: { type: String, required: true, unique: true },
  api_key: { type: String, unique: true },
  pages: [pageSchema],
  total_pages: { type: Number, default: 0 },
  crawl_started: { type: Date, default: Date.now },
  crawl_completed: { type: Date, default: null },
  status: { type: String, enum: ['pending', 'in_progress', 'completed', 'failed'], default: 'pending' },
  created_at: { type: Date, default: Date.now },
  updated_at: { type: Date, default: Date.now }
});

// Generate API key before saving
websiteSchema.pre('save', function(next) {
  if (!this.api_key) {
    this.api_key = crypto.randomBytes(32).toString('hex');
  }
  this.updated_at = new Date();
  next();
});

const Website = mongoose.model('Website', websiteSchema);

module.exports = { Website };
