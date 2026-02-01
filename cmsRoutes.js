const express = require('express');
const { Website } = require('./models');
const { authenticateApiKey, validateElementUpdate } = require('./middleware');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const router = express.Router();

// Configure multer for image upload
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = './uploads';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: function (req, file, cb) {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image files are allowed (jpeg, jpg, png, gif, webp)'));
    }
  }
});

// ===== PUBLIC ENDPOINTS (No Auth Required) =====

// Get single website with full data (including pages and elements)
router.get('/website/:websiteId', async (req, res) => {
  try {
    const { websiteId } = req.params;
    const website = await Website.findById(websiteId);

    if (!website) {
      return res.status(404).json({ error: 'Website not found' });
    }

    res.json(website);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 1. POST /api/v1/websites - Register website
router.post('/websites', async (req, res) => {
  try {
    const { url } = req.body;

    if (!url) {
      return res.status(400).json({ 
        error: 'URL is required',
        message: 'Please provide a website URL'
      });
    }

    // Validate URL
    try {
      new URL(url);
    } catch (error) {
      return res.status(400).json({ 
        error: 'Invalid URL format',
        message: 'Please provide a valid URL'
      });
    }

    // Check if website already exists
    let website = await Website.findOne({ website_url: url });
    
    if (website) {
      return res.status(200).json({
        message: 'Website already registered',
        website_id: website._id,
        website_url: website.website_url,
        api_key: website.api_key,
        status: website.status
      });
    }

    // Create new website
    website = new Website({
      website_url: url,
      status: 'pending'
    });

    await website.save();

    res.status(201).json({
      message: 'Website registered successfully',
      website_id: website._id,
      website_url: website.website_url,
      api_key: website.api_key,
      status: website.status
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 2. GET /api/v1/websites - List all websites
router.get('/websites', async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const skip = (page - 1) * limit;

    const websites = await Website.find({}, { pages: 0 })
      .sort({ created_at: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Website.countDocuments();

    res.json({
      websites,
      pagination: {
        current_page: parseInt(page),
        total_pages: Math.ceil(total / limit),
        total_websites: total,
        per_page: parseInt(limit)
      }
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ===== PROTECTED ENDPOINTS (API Key Required) =====

// 3. GET /api/v1/pages - Get pages for a website
router.get('/pages', authenticateApiKey, async (req, res) => {
  try {
    const { website_id } = req.query;
    const { page = 1, limit = 10 } = req.query;

    let website;
    
    if (website_id) {
      website = await Website.findById(website_id);
    } else {
      website = req.website; // From API key
    }

    if (!website) {
      return res.status(404).json({ error: 'Website not found' });
    }

    const skip = (page - 1) * limit;
    const pages = website.pages.slice(skip, skip + parseInt(limit));

    res.json({
      website_url: website.website_url,
      pages: pages.map(p => ({
        page_url: p.page_url,
        status: p.status,
        crawled_at: p.crawled_at,
        total_elements: p.elements.length
      })),
      pagination: {
        current_page: parseInt(page),
        total_pages: Math.ceil(website.pages.length / limit),
        total_pages_count: website.pages.length,
        per_page: parseInt(limit)
      }
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 4. GET /api/v1/content - Get content for a page
router.get('/content', authenticateApiKey, async (req, res) => {
  try {
    const { page_url } = req.query;

    if (!page_url) {
      return res.status(400).json({ 
        error: 'page_url is required',
        message: 'Please provide page_url query parameter'
      });
    }

    const website = req.website;
    const page = website.pages.find(p => p.page_url === page_url);

    if (!page) {
      return res.status(404).json({ 
        error: 'Page not found',
        message: `No page found with URL: ${page_url}`
      });
    }

    // Sort elements by DOM order
    const sortedElements = page.elements.sort((a, b) => a.dom_order - b.dom_order);

    res.json({
      page_url: page.page_url,
      status: page.status,
      crawled_at: page.crawled_at,
      total_elements: sortedElements.length,
      elements: sortedElements,
      modified_html: page.modified_html || null
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 5. PUT /api/v1/element/:cms_id - Update element
router.put('/element/:cms_id', authenticateApiKey, validateElementUpdate, async (req, res) => {
  try {
    const { cms_id } = req.params;
    const { text_content, image_src, attributes, inline_styles } = req.body;

    const website = req.website;
    let elementFound = false;
    let updatedElement = null;

    // Find and update element
    for (let page of website.pages) {
      const element = page.elements.find(e => e.cms_id === cms_id);
      if (element) {
        if (text_content !== undefined) element.text_content = text_content;
        if (image_src !== undefined) element.image_src = image_src;
        if (attributes !== undefined) element.attributes = attributes;
        if (inline_styles !== undefined) element.inline_styles = inline_styles;
        
        elementFound = true;
        updatedElement = element;
        break;
      }
    }

    if (!elementFound) {
      return res.status(404).json({ 
        error: 'Element not found',
        message: `No element found with cms_id: ${cms_id}`
      });
    }

    await website.save();

    res.json({
      message: 'Element updated successfully',
      element: updatedElement
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 6. POST /api/v1/image-upload - Upload image
router.post('/image-upload', authenticateApiKey, upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ 
        error: 'No image provided',
        message: 'Please upload an image file'
      });
    }

    const imageUrl = `/uploads/${req.file.filename}`;

    res.json({
      message: 'Image uploaded successfully',
      image_url: imageUrl,
      full_url: `${req.protocol}://${req.get('host')}${imageUrl}`,
      filename: req.file.filename,
      size: req.file.size
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 7. DELETE /api/v1/website - Delete website
router.delete('/website', authenticateApiKey, async (req, res) => {
  try {
    const website = req.website;
    await Website.deleteOne({ _id: website._id });

    res.json({ 
      message: 'Website deleted successfully',
      website_url: website.website_url
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 8. GET /api/v1/stats - Get website statistics
router.get('/stats', authenticateApiKey, async (req, res) => {
  try {
    const website = req.website;

    const totalPages = website.pages.length;
    const totalElements = website.pages.reduce((sum, page) => sum + page.elements.length, 0);
    const successfulPages = website.pages.filter(p => p.status === 'success').length;
    const failedPages = website.pages.filter(p => p.status === 'failed').length;

    res.json({
      website_url: website.website_url,
      status: website.status,
      total_pages: totalPages,
      successful_pages: successfulPages,
      failed_pages: failedPages,
      total_elements: totalElements,
      crawl_started: website.crawl_started,
      crawl_completed: website.crawl_completed,
      created_at: website.created_at,
      updated_at: website.updated_at
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 9. GET /api/v1/download-html/:page_url - Download modified HTML
router.get('/download-html', authenticateApiKey, async (req, res) => {
  try {
    const { page_url } = req.query;

    if (!page_url) {
      return res.status(400).json({ 
        error: 'page_url is required',
        message: 'Please provide page_url query parameter'
      });
    }

    const website = req.website;
    const page = website.pages.find(p => p.page_url === page_url);

    if (!page) {
      return res.status(404).json({ 
        error: 'Page not found',
        message: `No page found with URL: ${page_url}`
      });
    }

    if (!page.modified_html) {
      return res.status(404).json({ 
        error: 'Modified HTML not available',
        message: 'This page was crawled before HTML storage feature was added. Please re-crawl the website.'
      });
    }

    // Set headers for file download
    res.setHeader('Content-Type', 'text/html');
    res.setHeader('Content-Disposition', `attachment; filename="index-with-cms-ids.html"`);
    res.send(page.modified_html);

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
