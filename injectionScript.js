// Frontend injection script - Add this to your website
(function() {
  const CMS_API_URL = 'http://localhost:3000/api';
  
  // Get current website and page URL
  const websiteUrl = window.location.origin;
  const pageUrl = window.location.href.split('#')[0].split('?')[0];

  // Fetch CMS data and inject
  async function loadCMSContent() {
    try {
      const encodedWebsite = encodeURIComponent(websiteUrl);
      const encodedPage = encodeURIComponent(pageUrl);
      
      const response = await fetch(
        `${CMS_API_URL}/cms/page/${encodedWebsite}/${encodedPage}`
      );
      
      if (!response.ok) {
        console.log('No CMS data found for this page');
        return;
      }

      const data = await response.json();
      
      // Inject content into DOM
      data.elements.forEach(element => {
        const domElement = document.querySelector(`[data-cms-id="${element.cms_id}"]`);
        if (domElement) {
          // Update text content
          if (element.text_content && domElement.tagName !== 'IMG') {
            domElement.textContent = element.text_content;
          }
          
          // Update image src
          if (element.image_src && domElement.tagName === 'IMG') {
            domElement.src = element.image_src;
          }
          
          // Update attributes
          if (element.attributes) {
            Object.entries(element.attributes).forEach(([key, value]) => {
              if (key !== 'data-cms-id') {
                domElement.setAttribute(key, value);
              }
            });
          }
          
          // Update inline styles
          if (element.inline_styles) {
            domElement.setAttribute('style', element.inline_styles);
          }
        }
      });

      console.log(`CMS: Loaded ${data.elements.length} elements`);
      
    } catch (error) {
      console.error('CMS injection error:', error);
    }
  }

  // Load content when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadCMSContent);
  } else {
    loadCMSContent();
  }

  // Expose API for manual refresh
  window.CMS = {
    refresh: loadCMSContent,
    apiUrl: CMS_API_URL
  };
})();
