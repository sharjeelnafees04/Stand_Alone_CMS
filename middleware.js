const { Website } = require('./models');

// API Key Authentication Middleware
async function authenticateApiKey(req, res, next) {
  try {
    const apiKey = req.headers['x-api-key'];
    
    if (!apiKey) {
      return res.status(401).json({ 
        error: 'API key is required',
        message: 'Please provide X-API-Key header'
      });
    }

    const website = await Website.findOne({ api_key: apiKey });
    
    if (!website) {
      return res.status(401).json({ 
        error: 'Invalid API key',
        message: 'The provided API key is not valid'
      });
    }

    // Attach website to request
    req.website = website;
    next();
    
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

// Validation Middleware
function validateWebsiteUrl(req, res, next) {
  const { url } = req.body;
  
  if (!url) {
    return res.status(400).json({ 
      error: 'URL is required',
      message: 'Please provide a valid website URL'
    });
  }

  try {
    new URL(url);
    next();
  } catch (error) {
    return res.status(400).json({ 
      error: 'Invalid URL format',
      message: 'Please provide a valid URL (e.g., https://example.com)'
    });
  }
}

function validateElementUpdate(req, res, next) {
  const { text_content, image_src, attributes, inline_styles } = req.body;
  
  if (!text_content && !image_src && !attributes && !inline_styles) {
    return res.status(400).json({ 
      error: 'No update data provided',
      message: 'Please provide at least one field to update'
    });
  }

  next();
}

// Error Handler Middleware
function errorHandler(err, req, res, next) {
  console.error('Error:', err);
  
  if (err.name === 'ValidationError') {
    return res.status(400).json({ 
      error: 'Validation Error',
      message: err.message 
    });
  }
  
  if (err.name === 'CastError') {
    return res.status(400).json({ 
      error: 'Invalid ID format',
      message: 'The provided ID is not valid'
    });
  }

  res.status(500).json({ 
    error: 'Internal Server Error',
    message: err.message 
  });
}

module.exports = {
  authenticateApiKey,
  validateWebsiteUrl,
  validateElementUpdate,
  errorHandler
};
