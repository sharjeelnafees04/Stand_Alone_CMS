/**
 * Headless CMS SDK
 * Version: 1.0.0
 * 
 * Automatically replaces DOM content with CMS data
 * Works with: Plain HTML, React, Vue, Angular, and any SPA
 */

(function(window) {
  'use strict';

  // SDK Configuration
  const CMS_SDK = {
    version: '1.0.0',
    config: {
      apiUrl: null,
      apiKey: null,
      autoInit: true,
      retryAttempts: 3,
      retryDelay: 1000,
      debug: false,
      observeDOM: true,
      updateInterval: null // Set to number (ms) for polling
    },
    state: {
      initialized: false,
      currentPageUrl: null,
      contentCache: {},
      observer: null,
      updateTimer: null
    }
  };

  /**
   * Initialize SDK
   * @param {Object} options - Configuration options
   */
  CMS_SDK.init = function(options) {
    if (this.state.initialized) {
      this.log('SDK already initialized');
      return;
    }

    // Merge options
    Object.assign(this.config, options);

    // Validate required config
    if (!this.config.apiUrl) {
      console.error('CMS SDK: apiUrl is required');
      return;
    }

    if (!this.config.apiKey) {
      console.error('CMS SDK: apiKey is required');
      return;
    }

    this.state.initialized = true;
    this.log('SDK initialized', this.config);

    // Load content for current page
    this.loadPageContent();

    // Setup DOM observer for SPA route changes
    if (this.config.observeDOM) {
      this.setupDOMObserver();
    }

    // Setup polling if configured
    if (this.config.updateInterval) {
      this.setupPolling();
    }

    // Listen for route changes (for SPAs)
    this.setupRouteListener();
  };

  /**
   * Get current page URL (without hash and query params)
   */
  CMS_SDK.getCurrentPageUrl = function() {
    const url = window.location.href.split('#')[0].split('?')[0];
    return url;
  };

  /**
   * Load content for current page
   */
  CMS_SDK.loadPageContent = async function() {
    const pageUrl = this.getCurrentPageUrl();

    // Check if URL changed
    if (this.state.currentPageUrl === pageUrl && this.state.contentCache[pageUrl]) {
      this.log('Using cached content for:', pageUrl);
      this.applyContent(this.state.contentCache[pageUrl]);
      return;
    }

    this.state.currentPageUrl = pageUrl;
    this.log('Loading content for:', pageUrl);

    try {
      const content = await this.fetchContent(pageUrl);
      
      if (content && content.elements) {
        this.state.contentCache[pageUrl] = content;
        this.applyContent(content);
        this.log('Content applied successfully');
      }
    } catch (error) {
      console.error('CMS SDK: Failed to load content', error);
    }
  };

  /**
   * Fetch content from CMS API with retry logic
   */
  CMS_SDK.fetchContent = async function(pageUrl, attempt = 1) {
    try {
      const encodedUrl = encodeURIComponent(pageUrl);
      const response = await fetch(
        `${this.config.apiUrl}/api/v1/content?page_url=${encodedUrl}`,
        {
          headers: {
            'X-API-Key': this.config.apiKey
          }
        }
      );

      if (!response.ok) {
        if (response.status === 404) {
          this.log('No CMS content found for this page');
          return null;
        }
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      return data;

    } catch (error) {
      if (attempt < this.config.retryAttempts) {
        this.log(`Retry attempt ${attempt + 1}/${this.config.retryAttempts}`);
        await this.sleep(this.config.retryDelay);
        return this.fetchContent(pageUrl, attempt + 1);
      }
      throw error;
    }
  };

  /**
   * Apply content to DOM elements
   */
  CMS_SDK.applyContent = function(content) {
    if (!content || !content.elements) return;

    const elements = content.elements;
    let updatedCount = 0;

    elements.forEach(element => {
      const domElement = document.querySelector(`[data-cms-id="${element.cms_id}"]`);
      
      if (domElement) {
        this.updateElement(domElement, element);
        updatedCount++;
      }
    });

    this.log(`Updated ${updatedCount}/${elements.length} elements`);

    // Dispatch custom event
    window.dispatchEvent(new CustomEvent('cms-content-updated', {
      detail: { updatedCount, totalElements: elements.length }
    }));
  };

  /**
   * Update single DOM element
   */
  CMS_SDK.updateElement = function(domElement, cmsElement) {
    const tagName = domElement.tagName.toLowerCase();

    // Update text content (for non-image elements)
    if (cmsElement.text_content && tagName !== 'img') {
      // Check if element has children (complex structure)
      if (domElement.children.length === 0) {
        domElement.textContent = cmsElement.text_content;
      } else {
        // For elements with children, update innerHTML carefully
        domElement.innerHTML = cmsElement.text_content;
      }
    }

    // Update image src
    if (cmsElement.image_src && tagName === 'img') {
      domElement.src = cmsElement.image_src;
    }

    // Update link href
    if (cmsElement.attributes && cmsElement.attributes.href && tagName === 'a') {
      domElement.href = cmsElement.attributes.href;
    }

    // Update attributes
    if (cmsElement.attributes) {
      Object.entries(cmsElement.attributes).forEach(([key, value]) => {
        if (key !== 'data-cms-id') {
          domElement.setAttribute(key, value);
        }
      });
    }

    // Update inline styles
    if (cmsElement.inline_styles) {
      domElement.setAttribute('style', cmsElement.inline_styles);
    }
  };

  /**
   * Setup DOM observer for SPA route changes
   */
  CMS_SDK.setupDOMObserver = function() {
    // Observe URL changes
    let lastUrl = this.getCurrentPageUrl();

    const checkUrlChange = () => {
      const currentUrl = this.getCurrentPageUrl();
      if (currentUrl !== lastUrl) {
        this.log('URL changed:', currentUrl);
        lastUrl = currentUrl;
        this.loadPageContent();
      }
    };

    // Check every 500ms
    setInterval(checkUrlChange, 500);

    // Also observe DOM mutations
    this.state.observer = new MutationObserver((mutations) => {
      // Check if new elements with data-cms-id were added
      let hasNewCmsElements = false;
      
      mutations.forEach(mutation => {
        mutation.addedNodes.forEach(node => {
          if (node.nodeType === 1) { // Element node
            if (node.hasAttribute && node.hasAttribute('data-cms-id')) {
              hasNewCmsElements = true;
            }
            // Check children
            if (node.querySelectorAll) {
              const cmsElements = node.querySelectorAll('[data-cms-id]');
              if (cmsElements.length > 0) {
                hasNewCmsElements = true;
              }
            }
          }
        });
      });

      if (hasNewCmsElements) {
        this.log('New CMS elements detected, reapplying content');
        const cachedContent = this.state.contentCache[this.state.currentPageUrl];
        if (cachedContent) {
          this.applyContent(cachedContent);
        }
      }
    });

    this.state.observer.observe(document.body, {
      childList: true,
      subtree: true
    });

    this.log('DOM observer setup complete');
  };

  /**
   * Setup route listener for SPAs
   */
  CMS_SDK.setupRouteListener = function() {
    // Listen for popstate (back/forward buttons)
    window.addEventListener('popstate', () => {
      this.log('popstate event detected');
      this.loadPageContent();
    });

    // Listen for pushState and replaceState
    const originalPushState = history.pushState;
    const originalReplaceState = history.replaceState;

    history.pushState = (...args) => {
      originalPushState.apply(history, args);
      this.log('pushState detected');
      this.loadPageContent();
    };

    history.replaceState = (...args) => {
      originalReplaceState.apply(history, args);
      this.log('replaceState detected');
      this.loadPageContent();
    };

    this.log('Route listener setup complete');
  };

  /**
   * Setup polling for content updates
   */
  CMS_SDK.setupPolling = function() {
    this.state.updateTimer = setInterval(() => {
      this.log('Polling for content updates');
      // Clear cache to force fresh fetch
      delete this.state.contentCache[this.state.currentPageUrl];
      this.loadPageContent();
    }, this.config.updateInterval);

    this.log(`Polling setup: ${this.config.updateInterval}ms`);
  };

  /**
   * Refresh content manually
   */
  CMS_SDK.refresh = function() {
    this.log('Manual refresh triggered');
    delete this.state.contentCache[this.state.currentPageUrl];
    this.loadPageContent();
  };

  /**
   * Clear cache
   */
  CMS_SDK.clearCache = function() {
    this.state.contentCache = {};
    this.log('Cache cleared');
  };

  /**
   * Destroy SDK
   */
  CMS_SDK.destroy = function() {
    if (this.state.observer) {
      this.state.observer.disconnect();
    }
    if (this.state.updateTimer) {
      clearInterval(this.state.updateTimer);
    }
    this.state.initialized = false;
    this.log('SDK destroyed');
  };

  /**
   * Utility: Sleep
   */
  CMS_SDK.sleep = function(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  };

  /**
   * Utility: Debug log
   */
  CMS_SDK.log = function(...args) {
    if (this.config.debug) {
      console.log('[CMS SDK]', ...args);
    }
  };

  // Auto-initialize if config is in window
  if (window.CMS_CONFIG) {
    document.addEventListener('DOMContentLoaded', () => {
      CMS_SDK.init(window.CMS_CONFIG);
    });
  }

  // Expose SDK globally
  window.CMS = CMS_SDK;

})(window);
