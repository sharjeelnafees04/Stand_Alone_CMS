const { Cluster } = require('puppeteer-cluster');
const { v4: uuidv4 } = require('uuid');
const config = require('./config');
const robotsChecker = require('./robotsChecker');
const { Website } = require('./models');

class WebCrawler {
  constructor() {
    this.cluster = null;
    this.visitedUrls = new Set();
    this.urlQueue = [];
    this.baseUrl = null;
    this.baseDomain = null;
    this.currentDepth = new Map();
    this.pageCount = 0;
  }

  async initialize() {
    this.cluster = await Cluster.launch({
      concurrency: Cluster.CONCURRENCY_CONTEXT,
      maxConcurrency: config.crawler.concurrentBrowsers,
      puppeteerOptions: {
        headless: 'new',
        args: ['--no-sandbox', '--disable-setuid-sandbox']
      },
      timeout: config.crawler.timeout
    });

    await this.cluster.task(async ({ page, data }) => {
      return await this.crawlPage(page, data.url, data.depth);
    });
  }

  normalizeUrl(url) {
    try {
      const urlObj = new URL(url, this.baseUrl);
      urlObj.hash = '';
      return urlObj.href;
    } catch (error) {
      return null;
    }
  }

  isInternalLink(url) {
    try {
      const urlObj = new URL(url);
      return urlObj.hostname === this.baseDomain;
    } catch (error) {
      return false;
    }
  }

  async crawlPage(page, url, depth) {
    try {
      console.log(`Crawling: ${url} (depth: ${depth})`);

      // Check robots.txt
      const canCrawl = await robotsChecker.canCrawl(url);
      if (!canCrawl) {
        console.log(`Blocked by robots.txt: ${url}`);
        return null;
      }

      await page.setUserAgent(config.crawler.userAgent);
      await page.goto(url, { waitUntil: 'networkidle2', timeout: config.crawler.timeout });

      // Wait for dynamic content
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Extract and inject CMS IDs
      const pageData = await page.evaluate((targetElements) => {
        const elements = [];
        let domOrder = 0;

        // Helper function to generate XPath
        function getXPath(element) {
          if (element.id) {
            return `//*[@id="${element.id}"]`;
          }
          
          const paths = [];
          for (; element && element.nodeType === Node.ELEMENT_NODE; element = element.parentNode) {
            let index = 0;
            let hasFollowingSiblings = false;
            
            for (let sibling = element.previousSibling; sibling; sibling = sibling.previousSibling) {
              if (sibling.nodeType === Node.DOCUMENT_TYPE_NODE) continue;
              if (sibling.nodeName === element.nodeName) index++;
            }
            
            for (let sibling = element.nextSibling; sibling && !hasFollowingSiblings; sibling = sibling.nextSibling) {
              if (sibling.nodeName === element.nodeName) hasFollowingSiblings = true;
            }
            
            const tagName = element.nodeName.toLowerCase();
            const pathIndex = (index || hasFollowingSiblings) ? `[${index + 1}]` : '';
            paths.splice(0, 0, tagName + pathIndex);
          }
          
          return paths.length ? '/' + paths.join('/') : '';
        }

        targetElements.forEach(tagName => {
          const nodes = document.querySelectorAll(tagName);
          nodes.forEach(node => {
            const cmsId = crypto.randomUUID();
            node.setAttribute('data-cms-id', cmsId);

            const attributes = {};
            for (let attr of node.attributes) {
              if (attr.name !== 'data-cms-id') {
                attributes[attr.name] = attr.value;
              }
            }

            elements.push({
              cms_id: cmsId,
              tag_name: tagName,
              text_content: node.textContent?.trim().substring(0, 500) || '',
              image_src: tagName === 'img' ? node.src : null,
              attributes: attributes,
              inline_styles: node.getAttribute('style') || '',
              dom_order: domOrder++,
              xpath: getXPath(node) // Store XPath instead of CSS selector
            });
          });
        });

        return {
          elements,
          links: Array.from(document.querySelectorAll('a[href]')).map(a => a.href),
          modifiedHtml: document.documentElement.outerHTML
        };
      }, config.crawler.targetElements);

      // Store modified HTML
      const modifiedHtml = pageData.modifiedHtml;

      // Extract internal links for further crawling
      if (depth < config.crawler.maxDepth) {
        pageData.links.forEach(link => {
          const normalizedLink = this.normalizeUrl(link);
          if (normalizedLink && 
              this.isInternalLink(normalizedLink) && 
              !this.visitedUrls.has(normalizedLink) &&
              this.pageCount < config.crawler.maxPagesPerSite) {
            this.urlQueue.push({ url: normalizedLink, depth: depth + 1 });
          }
        });
      }

      return {
        page_url: url,
        elements: pageData.elements,
        modified_html: modifiedHtml,
        status: 'success'
      };

    } catch (error) {
      console.error(`Error crawling ${url}:`, error.message);
      return {
        page_url: url,
        elements: [],
        status: 'failed',
        error_message: error.message
      };
    }
  }

  async crawl(websiteUrl) {
    try {
      this.baseUrl = websiteUrl;
      const urlObj = new URL(websiteUrl);
      this.baseDomain = urlObj.hostname;
      this.visitedUrls.clear();
      this.urlQueue = [{ url: websiteUrl, depth: 0 }];
      this.pageCount = 0;

      // Create or update website document
      let website = await Website.findOne({ website_url: websiteUrl });
      if (!website) {
        website = new Website({
          website_url: websiteUrl,
          status: 'in_progress',
          pages: []
        });
      } else {
        website.status = 'in_progress';
        website.pages = [];
        website.crawl_started = new Date();
      }
      await website.save();

      await this.initialize();

      while (this.urlQueue.length > 0 && this.pageCount < config.crawler.maxPagesPerSite) {
        const { url, depth } = this.urlQueue.shift();
        
        if (this.visitedUrls.has(url)) continue;
        
        this.visitedUrls.add(url);
        this.pageCount++;

        const pageData = await this.cluster.execute({ url, depth });
        
        if (pageData) {
          website.pages.push(pageData);
          await website.save();
        }
      }

      await this.cluster.idle();
      await this.cluster.close();

      // Update website status
      website.status = 'completed';
      website.crawl_completed = new Date();
      website.total_pages = website.pages.length;
      await website.save();

      return website;

    } catch (error) {
      console.error('Crawl error:', error);
      throw error;
    }
  }
}

module.exports = WebCrawler;
