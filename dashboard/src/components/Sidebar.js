import React from 'react';
import { Link, useLocation } from 'react-router-dom';

function Sidebar({ onLogout }) {
  const location = useLocation();

  const isActive = (path) => {
    return location.pathname === path ? 'bg-blue-700' : '';
  };

  return (
    <div className="w-64 bg-blue-600 text-white flex flex-col">
      <div className="p-6 border-b border-blue-700">
        <h1 className="text-2xl font-bold">CMS Dashboard</h1>
      </div>

      <nav className="flex-1 p-4">
        <Link
          to="/"
          className={`block px-4 py-3 rounded mb-2 hover:bg-blue-700 transition ${isActive('/')}`}
        >
          📊 Dashboard
        </Link>
        
        <Link
          to="/websites"
          className={`block px-4 py-3 rounded mb-2 hover:bg-blue-700 transition ${isActive('/websites')}`}
        >
          🌐 Websites
        </Link>
      </nav>

      <div className="p-4 border-t border-blue-700">
        <button
          onClick={onLogout}
          className="w-full px-4 py-3 bg-red-500 rounded hover:bg-red-600 transition"
        >
          🚪 Logout
        </button>
      </div>
    </div>
  );
}

export default Sidebar;
