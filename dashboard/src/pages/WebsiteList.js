import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from '../api/axios';
import { toast } from 'react-toastify';

function WebsiteList() {
  const [websites, setWebsites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newWebsiteUrl, setNewWebsiteUrl] = useState('');
  const [adding, setAdding] = useState(false);
  const [crawling, setCrawling] = useState({});

  useEffect(() => {
    fetchWebsites();
  }, []);

  const fetchWebsites = async () => {
    try {
      const response = await axios.get('/websites');
      setWebsites(response.data.websites);
    } catch (error) {
      console.error('Error fetching websites:', error);
      toast.error('Failed to load websites');
    } finally {
      setLoading(false);
    }
  };

  const handleAddWebsite = async (e) => {
    e.preventDefault();
    
    if (!newWebsiteUrl) {
      toast.error('Please enter website URL');
      return;
    }

    setAdding(true);

    try {
      const response = await axios.post('/websites', { url: newWebsiteUrl });
      
      if (response.data.api_key) {
        // Store API key for this website
        const apiKeys = JSON.parse(localStorage.getItem('cms_api_keys') || '{}');
        apiKeys[newWebsiteUrl] = response.data.api_key;
        localStorage.setItem('cms_api_keys', JSON.stringify(apiKeys));
        
        toast.success('Website added successfully!');
        setShowAddModal(false);
        setNewWebsiteUrl('');
        fetchWebsites();
      }
    } catch (error) {
      console.error('Error adding website:', error);
      toast.error(error.response?.data?.error || 'Failed to add website');
    } finally {
      setAdding(false);
    }
  };

  const handleCrawl = async (website) => {
    setCrawling({ ...crawling, [website._id]: true });
    
    try {
      // Set API key for this website
      const apiKeys = JSON.parse(localStorage.getItem('cms_api_keys') || '{}');
      if (apiKeys[website.website_url]) {
        localStorage.setItem('cms_api_key', apiKeys[website.website_url]);
      }

      await axios.post('/crawl', { url: website.website_url }, {
        baseURL: 'http://localhost:3000/api'
      });
      
      toast.success('Crawl started! This may take a few minutes...');
      
      // Poll for status
      const checkStatus = setInterval(async () => {
        try {
          const response = await axios.get(`/status/${encodeURIComponent(website.website_url)}`, {
            baseURL: 'http://localhost:3000/api'
          });
          
          if (response.data.status === 'completed') {
            clearInterval(checkStatus);
            toast.success('✅ Crawl completed successfully!');
            setCrawling({ ...crawling, [website._id]: false });
            // Refresh website list
            fetchWebsites();
          } else if (response.data.status === 'failed') {
            clearInterval(checkStatus);
            toast.error('Crawl failed');
            setCrawling({ ...crawling, [website._id]: false });
          }
        } catch (error) {
          clearInterval(checkStatus);
          setCrawling({ ...crawling, [website._id]: false });
        }
      }, 5000);

    } catch (error) {
      console.error('Error starting crawl:', error);
      toast.error('Failed to start crawl');
      setCrawling({ ...crawling, [website._id]: false });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-xl text-gray-600">Loading websites...</div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-800">My Websites</h1>
        <button
          onClick={() => setShowAddModal(true)}
          className="bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition font-medium"
        >
          + Add Website
        </button>
      </div>

      {websites.length === 0 ? (
        <div className="bg-white p-12 rounded-lg shadow text-center">
          <div className="text-6xl mb-4">🌐</div>
          <p className="text-xl text-gray-600 mb-2">No websites added yet</p>
          <p className="text-gray-500 mb-6">Add your first website to get started</p>
          <button
            onClick={() => setShowAddModal(true)}
            className="bg-blue-600 text-white px-8 py-3 rounded-lg hover:bg-blue-700 transition"
          >
            Add Your First Website
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {websites.map((website) => (
            <div key={website._id} className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition">
              <div className="mb-4">
                <h3 className="text-lg font-bold text-gray-800 mb-2 truncate" title={website.website_url}>
                  {website.website_url}
                </h3>
                <span className={`inline-block px-3 py-1 rounded text-sm ${
                  website.status === 'completed' ? 'bg-green-100 text-green-800' :
                  website.status === 'in_progress' ? 'bg-yellow-100 text-yellow-800' :
                  'bg-gray-100 text-gray-800'
                }`}>
                  {website.status}
                </span>
              </div>

              <div className="space-y-2 text-sm text-gray-600 mb-4">
                <div className="flex justify-between">
                  <span>Total Pages:</span>
                  <span className="font-medium">{website.total_pages || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span>Created:</span>
                  <span className="font-medium">
                    {new Date(website.created_at).toLocaleDateString()}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                {/* Always show crawl button */}
                <button
                  onClick={() => handleCrawl(website)}
                  disabled={crawling[website._id]}
                  className="w-full bg-purple-600 text-white py-2 rounded hover:bg-purple-700 transition disabled:bg-gray-400"
                >
                  {crawling[website._id] ? '⏳ Crawling...' : '🔍 Crawl Website'}
                </button>
                
                {website.status === 'completed' && website.total_pages > 0 && (
                  <Link
                    to={`/pages/${website._id}`}
                    className="block w-full text-center bg-blue-600 text-white py-2 rounded hover:bg-blue-700 transition"
                  >
                    📄 View Pages & Edit ({website.total_pages} pages)
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Website Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-8 rounded-lg shadow-2xl w-full max-w-md">
            <h2 className="text-2xl font-bold mb-4 text-gray-800">Add New Website</h2>
            
            <form onSubmit={handleAddWebsite}>
              <div className="mb-6">
                <label className="block text-gray-700 font-medium mb-2">
                  Website URL
                </label>
                <input
                  type="url"
                  value={newWebsiteUrl}
                  onChange={(e) => setNewWebsiteUrl(e.target.value)}
                  placeholder="https://example.com"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
                <p className="text-sm text-gray-500 mt-2">
                  Enter the full URL of the website you want to manage
                </p>
              </div>

              <div className="flex space-x-3">
                <button
                  type="submit"
                  disabled={adding}
                  className="flex-1 bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 transition disabled:bg-gray-400"
                >
                  {adding ? 'Adding...' : 'Add Website'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddModal(false);
                    setNewWebsiteUrl('');
                  }}
                  className="flex-1 bg-gray-300 text-gray-700 py-3 rounded-lg hover:bg-gray-400 transition"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default WebsiteList;
