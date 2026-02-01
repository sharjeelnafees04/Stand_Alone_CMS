const express = require('express');
const WebCrawler = require('./crawler');
const { Website } = require('./models');
const cmsController = require('./cmsController');

const router = express.Router();

// Start crawl
router.post('/crawl', async (req, res) => {
  try {
    const { url } = req.body;

    if (!url) {
      return res.status(400).json({ error: 'URL is required' });
    }

    // Validate URL
    try {
      new URL(url);
    } catch (error) {
      return res.status(400).json({ error: 'Invalid URL format' });
    }

    // Start crawling in background
    res.json({ 
      message: 'Crawl started', 
      website_url: url,
      status: 'in_progress'
    });

    // Crawl asynchronously
    const crawler = new WebCrawler();
    crawler.crawl(url).catch(error => {
      console.error('Background crawl error:', error);
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get crawl status
router.get('/status/:websiteUrl', async (req, res) => {
  try {
    const websiteUrl = decodeURIComponent(req.params.websiteUrl);
    const website = await Website.findOne({ website_url: websiteUrl });

    if (!website) {
      return res.status(404).json({ error: 'Website not found' });
    }

    res.json({
      website_url: website.website_url,
      status: website.status,
      total_pages: website.total_pages,
      crawl_started: website.crawl_started,
      crawl_completed: website.crawl_completed
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get crawled data
router.get('/data/:websiteUrl', async (req, res) => {
  try {
    const websiteUrl = decodeURIComponent(req.params.websiteUrl);
    const website = await Website.findOne({ website_url: websiteUrl });

    if (!website) {
      return res.status(404).json({ error: 'Website not found' });
    }

    res.json(website);

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get all websites
router.get('/websites', async (req, res) => {
  try {
    const websites = await Website.find({}, { pages: 0 }).sort({ crawl_started: -1 });
    res.json(websites);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete website data
router.delete('/website/:websiteUrl', async (req, res) => {
  try {
    const websiteUrl = decodeURIComponent(req.params.websiteUrl);
    await Website.deleteOne({ website_url: websiteUrl });
    res.json({ message: 'Website data deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ===== CMS EDITING ROUTES =====

// Get single element
router.get('/cms/element/:websiteUrl/:pageUrl/:cmsId', cmsController.getElement.bind(cmsController));

// Get all elements for a page
router.get('/cms/page/:websiteUrl/:pageUrl', cmsController.getPageElements.bind(cmsController));

// Update single element
router.put('/cms/element/:websiteUrl/:pageUrl/:cmsId', cmsController.updateElement.bind(cmsController));

// Bulk update elements
router.put('/cms/page/:websiteUrl/:pageUrl/bulk', cmsController.bulkUpdateElements.bind(cmsController));

// Serve injection script
router.get('/cms/inject.js', (req, res) => {
  res.type('application/javascript');
  res.sendFile(__dirname + '/injectionScript.js');
});

module.exports = router;
