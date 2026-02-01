import React, { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import axios from '../api/axios';
import { toast } from 'react-toastify';

function ElementEditor() {
  const { websiteId, pageUrl } = useParams();
  const navigate = useNavigate();
  const [elements, setElements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingElement, setEditingElement] = useState(null);

  useEffect(() => {
    fetchElements();
  }, [pageUrl]);

  const fetchElements = async () => {
    try {
      // Get full website data with pages and elements
      const response = await axios.get(`/website/${websiteId}`);
      const website = response.data;
      
      if (!website) {
        toast.error('Website not found');
        navigate('/websites');
        return;
      }

      // Set API key
      const apiKeys = JSON.parse(localStorage.getItem('cms_api_keys') || '{}');
      if (apiKeys[website.website_url]) {
        localStorage.setItem('cms_api_key', apiKeys[website.website_url]);
      } else if (website.api_key) {
        localStorage.setItem('cms_api_key', website.api_key);
        apiKeys[website.website_url] = website.api_key;
        localStorage.setItem('cms_api_keys', JSON.stringify(apiKeys));
      }

      // Find page in website
      const decodedUrl = decodeURIComponent(pageUrl);
      const page = website.pages.find(p => p.page_url === decodedUrl);
      
      if (!page) {
        toast.error('Page not found. Please crawl the website again.');
        navigate(`/pages/${websiteId}`);
        return;
      }

      if (!page.elements || page.elements.length === 0) {
        toast.warning('No elements found on this page');
        setElements([]);
      } else {
        console.log('Elements loaded:', page.elements.length);
        setElements(page.elements);
      }
    } catch (error) {
      console.error('Error fetching elements:', error);
      toast.error('Failed to load elements');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (element) => {
    setEditingElement({ ...element });
  };

  const handleSave = async () => {
    if (!editingElement) return;

    setSaving(true);
    try {
      await axios.put(`/element/${editingElement.cms_id}`, {
        text_content: editingElement.text_content,
        inline_styles: editingElement.inline_styles
      });

      // Update local state
      setElements(elements.map(el => 
        el.cms_id === editingElement.cms_id ? editingElement : el
      ));

      setEditingElement(null);
      toast.success('✅ Element updated successfully!');
    } catch (error) {
      console.error('Error saving element:', error);
      toast.error('Failed to save element');
    } finally {
      setSaving(false);
    }
  };

  const handleImageUpload = async (element, file) => {
    const formData = new FormData();
    formData.append('image', file);

    try {
      const response = await axios.post('/image-upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      const imageUrl = response.data.full_url;

      await axios.put(`/element/${element.cms_id}`, {
        image_src: imageUrl
      });

      setElements(elements.map(el => 
        el.cms_id === element.cms_id ? { ...el, image_src: imageUrl } : el
      ));

      toast.success('✅ Image uploaded successfully!');
    } catch (error) {
      console.error('Error uploading image:', error);
      toast.error('Failed to upload image');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-xl text-gray-600">Loading elements...</div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <Link to={`/pages/${websiteId}`} className="text-blue-600 hover:underline mb-2 inline-block">
          ← Back to Pages
        </Link>
        <h1 className="text-3xl font-bold text-gray-800">Content Editor</h1>
        <p className="text-gray-600 mt-2">{decodeURIComponent(pageUrl)}</p>
        <p className="text-sm text-gray-500 mt-1">{elements.length} elements</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Elements List */}
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-gray-800 mb-4">Elements ({elements.length})</h2>
          
          {elements.length === 0 ? (
            <div className="bg-white p-12 rounded-lg shadow text-center">
              <div className="text-6xl mb-4">📝</div>
              <p className="text-xl text-gray-600 mb-2">No elements found</p>
              <p className="text-gray-500 mb-6">This page might not have been crawled properly</p>
              <Link
                to={`/pages/${websiteId}`}
                className="inline-block bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700 transition"
              >
                ← Back to Pages
              </Link>
            </div>
          ) : (
            elements.map((element) => (
            <div key={element.cms_id} className="bg-white p-4 rounded-lg shadow">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <span className="inline-block px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded font-medium">
                    {element.tag_name}
                  </span>
                  <span className="ml-2 text-xs text-gray-500">
                    Order: {element.dom_order}
                  </span>
                </div>
                <button
                  onClick={() => handleEdit(element)}
                  className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                >
                  ✏️ Edit
                </button>
              </div>

              {element.tag_name === 'img' ? (
                <div>
                  {element.image_src && (
                    <img 
                      src={element.image_src} 
                      alt="Element" 
                      className="w-full h-32 object-cover rounded mb-2"
                    />
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImageUpload(element, e.target.files[0])}
                    className="text-sm"
                  />
                </div>
              ) : (
                <p className="text-gray-700 text-sm line-clamp-3">
                  {element.text_content || '(empty)'}
                </p>
              )}

              {element.inline_styles && (
                <p className="text-xs text-gray-500 mt-2">
                  Styles: {element.inline_styles}
                </p>
              )}
            </div>
          ))
          )}
        </div>

        {/* Editor Panel */}
        <div className="sticky top-8">
          {editingElement ? (
            <div className="bg-white p-6 rounded-lg shadow">
              <h2 className="text-xl font-bold text-gray-800 mb-4">Edit Element</h2>
              
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Tag: {editingElement.tag_name}
                </label>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  CMS ID
                </label>
                <input
                  type="text"
                  value={editingElement.cms_id}
                  disabled
                  className="w-full px-3 py-2 border border-gray-300 rounded bg-gray-50 text-sm"
                />
              </div>

              {editingElement.tag_name !== 'img' && (
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Text Content
                  </label>
                  <textarea
                    value={editingElement.text_content || ''}
                    onChange={(e) => setEditingElement({
                      ...editingElement,
                      text_content: e.target.value
                    })}
                    rows="6"
                    className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              )}

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Inline Styles
                </label>
                <input
                  type="text"
                  value={editingElement.inline_styles || ''}
                  onChange={(e) => setEditingElement({
                    ...editingElement,
                    inline_styles: e.target.value
                  })}
                  placeholder="color: red; font-size: 20px;"
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex space-x-3">
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex-1 bg-green-600 text-white py-2 rounded hover:bg-green-700 transition disabled:bg-gray-400"
                >
                  {saving ? 'Saving...' : '💾 Save Changes'}
                </button>
                <button
                  onClick={() => setEditingElement(null)}
                  className="flex-1 bg-gray-300 text-gray-700 py-2 rounded hover:bg-gray-400 transition"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-white p-8 rounded-lg shadow text-center">
              <div className="text-6xl mb-4">✏️</div>
              <p className="text-gray-600">Select an element to edit</p>
            </div>
          )}

          {/* Preview iframe */}
          <div className="bg-white p-6 rounded-lg shadow mt-6">
            <h3 className="text-lg font-bold text-gray-800 mb-4">Live Preview</h3>
            <iframe
              src={decodeURIComponent(pageUrl)}
              className="w-full h-96 border border-gray-300 rounded"
              title="Live Preview"
            />
            <p className="text-xs text-gray-500 mt-2">
              💡 Add SDK script to your website to see changes live
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ElementEditor;
