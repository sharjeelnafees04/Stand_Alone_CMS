import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import WebsiteList from './pages/WebsiteList';
import PageList from './pages/PageList';
import ElementEditor from './pages/ElementEditor';
import Sidebar from './components/Sidebar';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(
    localStorage.getItem('cms_token') ? true : false
  );

  const handleLogin = (token) => {
    localStorage.setItem('cms_token', token);
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    localStorage.removeItem('cms_token');
    localStorage.removeItem('cms_api_key');
    setIsAuthenticated(false);
  };

  if (!isAuthenticated) {
    return (
      <>
        <Login onLogin={handleLogin} />
        <ToastContainer position="top-right" autoClose={3000} />
      </>
    );
  }

  return (
    <Router>
      <div className="flex h-screen bg-gray-100">
        <Sidebar onLogout={handleLogout} />
        
        <div className="flex-1 overflow-auto">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/websites" element={<WebsiteList />} />
            <Route path="/pages/:websiteId" element={<PageList />} />
            <Route path="/editor/:websiteId/:pageUrl" element={<ElementEditor />} />
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </div>
      </div>
      
      <ToastContainer position="top-right" autoClose={3000} />
    </Router>
  );
}

export default App;
