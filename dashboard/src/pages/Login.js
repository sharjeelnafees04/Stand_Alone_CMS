import React, { useState } from 'react';
import { toast } from 'react-toastify';

function Login({ onLogin }) {
  const [isSignup, setIsSignup] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!email || !password) {
      toast.error('Please fill all fields');
      return;
    }

    if (isSignup && !name) {
      toast.error('Please enter your name');
      return;
    }

    setLoading(true);

    try {
      // Simple auth - store in localStorage
      if (isSignup) {
        // Signup
        const users = JSON.parse(localStorage.getItem('cms_users') || '[]');
        
        // Check if user exists
        if (users.find(u => u.email === email)) {
          toast.error('User already exists');
          setLoading(false);
          return;
        }

        // Add new user
        users.push({ email, password, name });
        localStorage.setItem('cms_users', JSON.stringify(users));
        
        toast.success('Signup successful! Please login.');
        setIsSignup(false);
      } else {
        // Login
        const users = JSON.parse(localStorage.getItem('cms_users') || '[]');
        const user = users.find(u => u.email === email && u.password === password);
        
        if (!user) {
          toast.error('Invalid credentials');
          setLoading(false);
          return;
        }

        // Register/Get website and API key from backend
        try {
          const response = await fetch('http://localhost:3000/api/v1/websites', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url: 'http://localhost:8080' })
          });

          const data = await response.json();
          
          if (data.api_key) {
            // Store API key
            localStorage.setItem('cms_api_key', data.api_key);
            localStorage.setItem('cms_website_id', data.website_id);
            localStorage.setItem('cms_token', 'logged-in');
            localStorage.setItem('cms_user', JSON.stringify(user));
            
            onLogin('logged-in');
            toast.success('Login successful!');
          } else {
            toast.error('Failed to get API key');
          }
        } catch (error) {
          console.error('Backend error:', error);
          toast.error('Failed to connect to backend');
        }
      }
    } catch (error) {
      console.error('Auth error:', error);
      toast.error('Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-500 to-purple-600">
      <div className="bg-white p-8 rounded-lg shadow-2xl w-full max-w-md">
        <h1 className="text-3xl font-bold text-center mb-2 text-gray-800">
          CMS Dashboard
        </h1>
        <p className="text-center text-gray-600 mb-8">
          {isSignup ? 'Create your account' : 'Login to continue'}
        </p>

        <form onSubmit={handleSubmit}>
          {isSignup && (
            <div className="mb-4">
              <label className="block text-gray-700 font-medium mb-2">
                Full Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="John Doe"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required={isSignup}
              />
            </div>
          )}

          <div className="mb-4">
            <label className="block text-gray-700 font-medium mb-2">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@example.com"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <div className="mb-6">
            <label className="block text-gray-700 font-medium mb-2">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 transition disabled:bg-gray-400"
          >
            {loading ? 'Processing...' : (isSignup ? 'Sign Up' : 'Login')}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button
            onClick={() => setIsSignup(!isSignup)}
            className="text-blue-600 hover:underline text-sm"
          >
            {isSignup ? 'Already have an account? Login' : "Don't have an account? Sign Up"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default Login;
