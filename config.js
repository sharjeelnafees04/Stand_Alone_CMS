require('dotenv').config();

module.exports = {
  port: process.env.PORT || 3000,
  mongoUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/web_crawler',
  crawler: {
    maxDepth: parseInt(process.env.MAX_CRAWL_DEPTH) || 3,
    maxPagesPerSite: parseInt(process.env.MAX_PAGES_PER_SITE) || 50,
    concurrentBrowsers: parseInt(process.env.CONCURRENT_BROWSERS) || 2,
    timeout: 30000,
    userAgent: 'Mozilla/5.0 (compatible; WebCrawlerBot/1.0)',
    targetElements: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'span', 'img', 'button', 'a', 'section', 'div']
  }
};
