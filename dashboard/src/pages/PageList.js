import React, { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import axios from '../api/axios';
import { toast } from 'react-toastify';

function PageList() {
  const { websiteId } = useParams();
  const navigate = useNavigate();
  const [pages, setPages] = useState([]);
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPages();
  }, [websiteId]);

  const fetchPages = async () => {
    try {
      // Get full website data with pages
      const response = await axios.get(`/website/${websiteId}`);
      const website = response.data;
      
      if (!website) {
        toast.error('Website not found');
        navigate('/websites');
        return;
      }

      // Set API key for this website
      const apiKeys = JSON.parse(localStorage.getItem('cms_api_keys') || '{}');
      if (apiKeys[website.website_url]) {
        localStorage.setItem('cms_api_key', apiKeys[website.website_url]);
      } else if (website.api_key) {
        localStorage.setItem('cms_api_key', website.api_key);
        apiKeys[website.website_url] = website.api_key;
        localStorage.setItem('cms_api_keys', JSON.stringify(apiKeys));
      }

      setWebsiteUrl(website.website_url);
      
      // Check if pages exist
      if (!website.pages || website.pages.length === 0) {
        toast.warning('No pages found. Please crawl the website first.');
        setPages([]);
      } else {
        setPages(website.pages);
      }
    } catch (error) {
      console.error('Error fetching pages:', error);
      toast.error('Failed to load pages');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-xl text-gray-600">Loading pages...</div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <Link to="/websites" className="text-blue-600 hover:underline mb-2 inline-block">
          ← Back to Websites
        </Link>
        <h1 className="text-3xl font-bold text-gray-800">{websiteUrl}</h1>
        <p className="text-gray-600 mt-2">{pages.length} pages found</p>
      </div>

      {pages.length === 0 ? (
        <div className="bg-white p-12 rounded-lg shadow text-center">
          <div className="text-6xl mb-4">📄</div>
          <p className="text-xl text-gray-600 mb-2">No pages found</p>
          <p className="text-gray-500 mb-6">This website hasn't been crawled yet</p>
          <Link
            to="/websites"
            className="inline-block bg-purple-600 text-white px-8 py-3 rounded-lg hover:bg-purple-700 transition"
          >
            ← Back to Websites (Crawl First)
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {pages.map((page, index) => (
            <div key={index} className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <h3 className="text-lg font-medium text-gray-800 mb-2">
                    {page.page_url}
                  </h3>
                  <div className="flex items-center space-x-4 text-sm text-gray-600">
                    <span className={`px-3 py-1 rounded ${
                      page.status === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {page.status}
                    </span>
                    <span>{page.elements?.length || 0} elements</span>
                    <span>Crawled: {new Date(page.crawled_at).toLocaleString()}</span>
                  </div>
                </div>

                <Link
                  to={`/editor/${websiteId}/${encodeURIComponent(page.page_url)}`}
                  className="ml-4 bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700 transition"
                >
                  Edit Content
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default PageList;
