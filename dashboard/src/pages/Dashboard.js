import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from '../api/axios';
import { toast } from 'react-toastify';

function Dashboard() {
  const [user, setUser] = useState(null);
  const [websites, setWebsites] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const userData = JSON.parse(localStorage.getItem('cms_user') || '{}');
    setUser(userData);
    fetchWebsites();
  }, []);

  const fetchWebsites = async () => {
    try {
      const response = await axios.get('/websites');
      setWebsites(response.data.websites);
    } catch (error) {
      console.error('Error fetching websites:', error);
    } finally {
      setLoading(false);
    }
  };

  const totalPages = websites.reduce((sum, w) => sum + (w.total_pages || 0), 0);
  const completedWebsites = websites.filter(w => w.status === 'completed').length;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-xl text-gray-600">Loading...</div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800">Welcome back, {user?.name || 'Admin'}! 👋</h1>
        <p className="text-gray-600 mt-2">Here's what's happening with your websites</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 p-6 rounded-lg shadow text-white">
          <div className="text-sm mb-2 opacity-90">Total Websites</div>
          <div className="text-4xl font-bold">{websites.length}</div>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 p-6 rounded-lg shadow text-white">
          <div className="text-sm mb-2 opacity-90">Completed</div>
          <div className="text-4xl font-bold">{completedWebsites}</div>
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-purple-600 p-6 rounded-lg shadow text-white">
          <div className="text-sm mb-2 opacity-90">Total Pages</div>
          <div className="text-4xl font-bold">{totalPages}</div>
        </div>

        <div className="bg-gradient-to-br from-orange-500 to-orange-600 p-6 rounded-lg shadow text-white">
          <div className="text-sm mb-2 opacity-90">Pending</div>
          <div className="text-4xl font-bold">
            {websites.filter(w => w.status === 'pending').length}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Websites */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-bold mb-4 text-gray-800">Recent Websites</h2>
          
          {websites.length === 0 ? (
            <div className="text-center py-8">
              <div className="text-6xl mb-4">🌐</div>
              <p className="text-gray-600 mb-4">No websites yet</p>
              <Link
                to="/websites"
                className="inline-block bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700 transition"
              >
                Add Your First Website
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {websites.slice(0, 5).map((website) => (
                <div key={website._id} className="flex items-center justify-between p-3 border border-gray-200 rounded hover:bg-gray-50 transition">
                  <div className="flex-1">
                    <div className="font-medium text-gray-800 truncate" title={website.website_url}>
                      {website.website_url}
                    </div>
                    <div className="text-sm text-gray-500">
                      {website.total_pages || 0} pages
                    </div>
                  </div>
                  <span className={`px-3 py-1 rounded text-xs ${
                    website.status === 'completed' ? 'bg-green-100 text-green-800' :
                    website.status === 'in_progress' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {website.status}
                  </span>
                </div>
              ))}
              
              {websites.length > 5 && (
                <Link
                  to="/websites"
                  className="block text-center text-blue-600 hover:underline text-sm mt-4"
                >
                  View all {websites.length} websites →
                </Link>
              )}
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-bold mb-4 text-gray-800">Quick Actions</h2>
          
          <div className="space-y-3">
            <Link
              to="/websites"
              className="block p-4 border-2 border-blue-200 rounded-lg hover:border-blue-400 hover:bg-blue-50 transition"
            >
              <div className="flex items-center">
                <div className="text-3xl mr-4">➕</div>
                <div>
                  <div className="font-medium text-gray-800">Add New Website</div>
                  <div className="text-sm text-gray-600">Register a new website to manage</div>
                </div>
              </div>
            </Link>

            <Link
              to="/websites"
              className="block p-4 border-2 border-green-200 rounded-lg hover:border-green-400 hover:bg-green-50 transition"
            >
              <div className="flex items-center">
                <div className="text-3xl mr-4">🌐</div>
                <div>
                  <div className="font-medium text-gray-800">Manage Websites</div>
                  <div className="text-sm text-gray-600">View and edit your websites</div>
                </div>
              </div>
            </Link>

            <div className="p-4 border-2 border-gray-200 rounded-lg bg-gray-50">
              <div className="flex items-center">
                <div className="text-3xl mr-4">📚</div>
                <div>
                  <div className="font-medium text-gray-800">Documentation</div>
                  <div className="text-sm text-gray-600">Learn how to use the CMS</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Getting Started Guide */}
      {websites.length === 0 && (
        <div className="mt-6 bg-blue-50 border border-blue-200 p-6 rounded-lg">
          <h3 className="text-lg font-bold text-blue-900 mb-3">🚀 Getting Started</h3>
          <ol className="space-y-2 text-blue-800">
            <li className="flex items-start">
              <span className="font-bold mr-2">1.</span>
              <span>Click "Add Website" to register your website</span>
            </li>
            <li className="flex items-start">
              <span className="font-bold mr-2">2.</span>
              <span>Click "Crawl Website" to extract all pages and content</span>
            </li>
            <li className="flex items-start">
              <span className="font-bold mr-2">3.</span>
              <span>Edit content from the dashboard</span>
            </li>
            <li className="flex items-start">
              <span className="font-bold mr-2">4.</span>
              <span>Add SDK script to your website to see changes live</span>
            </li>
          </ol>
        </div>
      )}
    </div>
  );
}

export default Dashboard;
