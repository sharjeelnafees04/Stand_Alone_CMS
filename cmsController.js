const { Website } = require('./models');

class CMSController {
  // Update element content
  async updateElement(req, res) {
    try {
      const { websiteUrl, pageUrl, cmsId } = req.params;
      const { text_content, attributes, inline_styles } = req.body;

      const website = await Website.findOne({ website_url: decodeURIComponent(websiteUrl) });
      if (!website) {
        return res.status(404).json({ error: 'Website not found' });
      }

      const page = website.pages.find(p => p.page_url === decodeURIComponent(pageUrl));
      if (!page) {
        return res.status(404).json({ error: 'Page not found' });
      }

      const element = page.elements.find(e => e.cms_id === cmsId);
      if (!element) {
        return res.status(404).json({ error: 'Element not found' });
      }

      // Update element
      if (text_content !== undefined) element.text_content = text_content;
      if (attributes !== undefined) element.attributes = attributes;
      if (inline_styles !== undefined) element.inline_styles = inline_styles;

      await website.save();

      res.json({ 
        message: 'Element updated successfully',
        element 
      });

    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // Get single element
  async getElement(req, res) {
    try {
      const { websiteUrl, pageUrl, cmsId } = req.params;

      const website = await Website.findOne({ website_url: decodeURIComponent(websiteUrl) });
      if (!website) {
        return res.status(404).json({ error: 'Website not found' });
      }

      const page = website.pages.find(p => p.page_url === decodeURIComponent(pageUrl));
      if (!page) {
        return res.status(404).json({ error: 'Page not found' });
      }

      const element = page.elements.find(e => e.cms_id === cmsId);
      if (!element) {
        return res.status(404).json({ error: 'Element not found' });
      }

      res.json(element);

    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // Get all elements for a page
  async getPageElements(req, res) {
    try {
      const { websiteUrl, pageUrl } = req.params;

      const website = await Website.findOne({ website_url: decodeURIComponent(websiteUrl) });
      if (!website) {
        return res.status(404).json({ error: 'Website not found' });
      }

      const page = website.pages.find(p => p.page_url === decodeURIComponent(pageUrl));
      if (!page) {
        return res.status(404).json({ error: 'Page not found' });
      }

      res.json({
        page_url: page.page_url,
        elements: page.elements,
        total_elements: page.elements.length
      });

    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // Bulk update elements
  async bulkUpdateElements(req, res) {
    try {
      const { websiteUrl, pageUrl } = req.params;
      const { updates } = req.body; // Array of { cms_id, text_content, attributes, inline_styles }

      const website = await Website.findOne({ website_url: decodeURIComponent(websiteUrl) });
      if (!website) {
        return res.status(404).json({ error: 'Website not found' });
      }

      const page = website.pages.find(p => p.page_url === decodeURIComponent(pageUrl));
      if (!page) {
        return res.status(404).json({ error: 'Page not found' });
      }

      let updatedCount = 0;
      updates.forEach(update => {
        const element = page.elements.find(e => e.cms_id === update.cms_id);
        if (element) {
          if (update.text_content !== undefined) element.text_content = update.text_content;
          if (update.attributes !== undefined) element.attributes = update.attributes;
          if (update.inline_styles !== undefined) element.inline_styles = update.inline_styles;
          updatedCount++;
        }
      });

      await website.save();

      res.json({ 
        message: `${updatedCount} elements updated successfully`,
        updated_count: updatedCount
      });

    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = new CMSController();
