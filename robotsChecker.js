const axios = require('axios');
const robotsParser = require('robots-parser');

class RobotsChecker {
  constructor() {
    this.cache = new Map();
  }

  async canCrawl(url) {
    try {
      const urlObj = new URL(url);
      const baseUrl = `${urlObj.protocol}//${urlObj.host}`;
      
      if (!this.cache.has(baseUrl)) {
        const robotsUrl = `${baseUrl}/robots.txt`;
        try {
          const response = await axios.get(robotsUrl, { timeout: 5000 });
          const robots = robotsParser(robotsUrl, response.data);
          this.cache.set(baseUrl, robots);
        } catch (error) {
          // If robots.txt doesn't exist, allow crawling
          this.cache.set(baseUrl, null);
        }
      }

      const robots = this.cache.get(baseUrl);
      if (!robots) return true;

      return robots.isAllowed(url, 'WebCrawlerBot');
    } catch (error) {
      console.error('Error checking robots.txt:', error.message);
      return true; // Allow by default if check fails
    }
  }
}

module.exports = new RobotsChecker();
