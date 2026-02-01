# 🎯 Complete Headless CMS System Guide

## 📋 Table of Contents
1. [System Overview](#system-overview)
2. [Architecture](#architecture)
3. [Module 1: Crawler](#module-1-crawler)
4. [Module 2: CMS APIs](#module-2-cms-apis)
5. [Module 3: JavaScript SDK](#module-3-javascript-sdk)
6. [Module 4: Admin Dashboard](#module-4-admin-dashboard)
7. [Database Structure](#database-structure)
8. [Complete Workflow](#complete-workflow)
9. [API Reference](#api-reference)

---

## 🎯 System Overview

### **Kya Hai Ye System?**
Ek complete Headless CMS jo kisi bhi website ke content ko manage kar sakta hai bina website ki code change kiye.

### **Components:**
1. **Backend Server** (Node.js + Express) - Port 3000
2. **MongoDB Database** - Port 27017
3. **JavaScript SDK** - Website pe inject hoti hai
4. **Admin Dashboard** (React) - Port 3001 (Module 4)

### **Kaise Kaam Karta Hai?**
```
Website → Crawl → Extract DOM → Save to MongoDB → Edit via Dashboard → SDK Updates Website
```

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     USER'S WEBSITE                          │
│  (https://example.com)                                      │
│  - Has data-cms-id attributes                               │
│  - Includes CMS SDK script                                  │
└────────────────┬────────────────────────────────────────────┘
                 │
                 │ SDK fetches content
                 ↓
┌─────────────────────────────────────────────────────────────┐
│              BACKEND SERVER (Port 3000)                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │   Crawler    │  │  CMS APIs    │  │  SDK Files   │     │
│  │   Module     │  │   Module     │  │   Module     │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
└────────────────┬────────────────────────────────────────────┘
                 │
                 │ Stores/Retrieves data
                 ↓
┌─────────────────────────────────────────────────────────────┐
│              MONGODB DATABASE (Port 27017)                  │
│  Collections:                                               │
│  - websites (website_url, api_key, pages[], status)        │
│  - pages (page_url, elements[], crawled_at)                │
│  - elements (cms_id, tag_name, text_content, etc.)         │
└────────────────┬────────────────────────────────────────────┘
                 │
                 │ Admin manages content
                 ↓
┌─────────────────────────────────────────────────────────────┐
│           ADMIN DASHBOARD (Port 3001)                       │
│  - Login                                                    │
│  - Website List                                             │
│  - Page List                                                │
│  - Element Editor                                           │
│  - Live Preview                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## 📦 Module 1: Crawler

### **Purpose:**
Website ko crawl karke DOM elements extract karna aur MongoDB mein save karna.

### **Files:**
- `crawler.js` - Main crawler logic
- `robotsChecker.js` - robots.txt validation

### **Kaise Kaam Karta Hai:**

#### **Step 1: Crawl Start**
```javascript
POST http://localhost:3000/api/crawl
Body: { "url": "https://example.com" }
```

#### **Step 2: Puppeteer Website Visit Karta Hai**
```javascript
// Browser open hota hai
const browser = await puppeteer.launch();
const page = await browser.newPage();

// Website load hoti hai (JavaScript execute hoti hai)
await page.goto('https://example.com');
```

#### **Step 3: DOM Elements Extract**
```javascript
// Ye elements extract hote hain:
const elements = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'span', 'img', 'button', 'a', 'section', 'div'];

// Har element ke liye:
{
  cms_id: "uuid-generated",           // Unique ID
  tag_name: "h1",                     // Element type
  text_content: "Heading text",       // Text
  image_src: "image.jpg",             // Image URL (if img)
  attributes: { class: "title" },     // HTML attributes
  inline_styles: "color: red;",       // Inline CSS
  dom_order: 0                        // Position in DOM
}
```

#### **Step 4: data-cms-id Inject**
```javascript
// Har element mein unique ID inject hoti hai
<h1 data-cms-id="550e8400-e29b-41d4-a716-446655440000">Heading</h1>
```

#### **Step 5: MongoDB Mein Save**
```javascript
// Website document create hota hai
{
  website_url: "https://example.com",
  api_key: "auto-generated-key",
  pages: [
    {
      page_url: "https://example.com",
      elements: [...extracted elements...],
      status: "success"
    }
  ],
  status: "completed"
}
```

### **Configuration:**
```javascript
// config.js
MAX_CRAWL_DEPTH: 3           // Kitni depth tak crawl kare
MAX_PAGES_PER_SITE: 50       // Maximum pages
CONCURRENT_BROWSERS: 2        // Parallel crawling
```

### **Features:**
✅ JavaScript execution (React/Vue apps work)
✅ robots.txt respect
✅ Infinite loop prevention
✅ Concurrent crawling
✅ Error handling

---

## 🔌 Module 2: CMS APIs

### **Purpose:**
Content ko manage karne ke liye REST APIs.

### **Files:**
- `cmsRoutes.js` - API endpoints
- `cmsController.js` - Business logic
- `middleware.js` - Authentication & validation
- `models.js` - MongoDB schemas

### **Base URL:**
```
http://localhost:3000/api/v1
```

### **APIs Detail:**

#### **1. Register Website**
```bash
POST /api/v1/websites
Body: { "url": "https://example.com" }

Response:
{
  "website_id": "697c6be8b7880d4b15bb7219",
  "website_url": "https://example.com",
  "api_key": "214f8e5716b2de7348bf2330212d3c500bcde2939d75d2c1945624cddc55400a",
  "status": "pending"
}
```

**Kya Hota Hai:**
1. URL validate hota hai
2. MongoDB mein website document create hota hai
3. Unique API key generate hota hai (crypto.randomBytes)
4. Response mein API key return hota hai

**MongoDB:**
```javascript
{
  _id: ObjectId("697c6be8b7880d4b15bb7219"),
  website_url: "https://example.com",
  api_key: "214f8e57...",
  pages: [],
  status: "pending",
  created_at: ISODate("2026-01-30T08:00:00Z")
}
```

---

#### **2. List Websites**
```bash
GET /api/v1/websites?page=1&limit=10

Response:
{
  "websites": [...],
  "pagination": {
    "current_page": 1,
    "total_pages": 5,
    "total_websites": 50
  }
}
```

**Kya Hota Hai:**
1. MongoDB se sari websites fetch hoti hain
2. Pagination apply hota hai
3. Pages array exclude hota hai (performance ke liye)

---

#### **3. Get Pages**
```bash
GET /api/v1/pages
Headers: X-API-Key: your-api-key

Response:
{
  "website_url": "https://example.com",
  "pages": [
    {
      "page_url": "https://example.com",
      "status": "success",
      "total_elements": 25
    }
  ]
}
```

**Kya Hota Hai:**
1. API key se website identify hoti hai (middleware)
2. Website ke sare pages return hote hain
3. Elements count show hota hai

**Authentication Flow:**
```javascript
// middleware.js
1. Request mein X-API-Key header check hota hai
2. MongoDB mein API key search hota hai
3. Agar valid hai to request proceed hoti hai
4. Agar invalid hai to 401 error
```

---

#### **4. Get Page Content**
```bash
GET /api/v1/content?page_url=https://example.com
Headers: X-API-Key: your-api-key

Response:
{
  "page_url": "https://example.com",
  "elements": [
    {
      "cms_id": "550e8400-e29b-41d4-a716-446655440000",
      "tag_name": "h1",
      "text_content": "Heading",
      "attributes": {},
      "inline_styles": "",
      "dom_order": 0
    }
  ]
}
```

**Kya Hota Hai:**
1. page_url se specific page find hota hai
2. Elements DOM order se sort hote hain
3. Sare elements return hote hain

---

#### **5. Update Element**
```bash
PUT /api/v1/element/550e8400-e29b-41d4-a716-446655440000
Headers: X-API-Key: your-api-key
Body: {
  "text_content": "New text",
  "inline_styles": "color: red;"
}

Response:
{
  "message": "Element updated successfully",
  "element": {...updated element...}
}
```

**Kya Hota Hai:**
1. cms_id se element find hota hai
2. Provided fields update hoti hain
3. MongoDB mein save hota hai
4. Updated element return hota hai

**MongoDB Update:**
```javascript
// Nested array mein element update
Website.pages[0].elements[2].text_content = "New text"
await website.save()
```

---

#### **6. Upload Image**
```bash
POST /api/v1/image-upload
Headers: X-API-Key: your-api-key
Form Data: image=@file.jpg

Response:
{
  "image_url": "/uploads/1738224000000-123456789.jpg",
  "full_url": "http://localhost:3000/uploads/1738224000000-123456789.jpg"
}
```

**Kya Hota Hai:**
1. Multer middleware file receive karta hai
2. File validate hoti hai (type, size)
3. Unique filename generate hoti hai
4. `uploads/` folder mein save hoti hai
5. URL return hota hai

**File Storage:**
```
uploads/
  └── 1738224000000-123456789.jpg
```

---

#### **7. Get Stats**
```bash
GET /api/v1/stats
Headers: X-API-Key: your-api-key

Response:
{
  "total_pages": 5,
  "successful_pages": 5,
  "failed_pages": 0,
  "total_elements": 125
}
```

---

#### **8. Delete Website**
```bash
DELETE /api/v1/website
Headers: X-API-Key: your-api-key

Response:
{
  "message": "Website deleted successfully"
}
```

---

## 🎨 Module 3: JavaScript SDK

### **Purpose:**
Website pe inject hoke CMS se content fetch karke DOM update karna.

### **Files:**
- `sdk/cms-sdk.js` (10KB) - Full version
- `sdk/cms-sdk.min.js` (4.6KB) - Minified

### **SDK URL:**
```
http://localhost:3000/sdk/cms-sdk.min.js
```

### **Kaise Use Karte Hain:**

#### **Method 1: URL Parameter (Recommended - Sirf 1 Line)**
```html
<!DOCTYPE html>
<html>
<body>
  <h1 data-cms-id="abc-123">Original Heading</h1>
  <p data-cms-id="def-456">Original text</p>

  <!-- CMS SDK - Sirf ye 1 line add karo -->
  <script src="http://localhost:3000/sdk/cms-sdk.min.js?key=YOUR_API_KEY"></script>
</body>
</html>
```

**API Key Kahan Se Milegi?**
1. Dashboard login karo: `http://localhost:3001`
2. Browser console kholo (F12)
3. Type karo: `localStorage.getItem('cms_api_key')`
4. Jo value aaye, wo copy karke `?key=` ke baad paste karo

#### **Method 2: Window Config (Advanced)**
```html
<!DOCTYPE html>
<html>
<body>
  <h1 data-cms-id="abc-123">Original Heading</h1>
  <p data-cms-id="def-456">Original text</p>

  <!-- CMS SDK with config -->
  <script>
    window.CMS_CONFIG = {
      apiUrl: 'http://localhost:3000',
      apiKey: 'your-api-key-here',
      debug: true
    };
  </script>
  <script src="http://localhost:3000/sdk/cms-sdk.min.js"></script>
</body>
</html>
```

### **SDK Workflow:**

#### **Step 1: Auto-Initialize**
```javascript
// Page load hone pe automatically init hota hai
document.addEventListener('DOMContentLoaded', () => {
  CMS.init(window.CMS_CONFIG);
});
```

#### **Step 2: Current URL Detect**
```javascript
// URL se hash aur query params remove hote hain
const pageUrl = window.location.href.split('#')[0].split('?')[0];
// https://example.com/about?id=123#section
// ↓
// https://example.com/about
```

#### **Step 3: API Call**
```javascript
// CMS API se content fetch hota hai
const response = await fetch(
  `http://localhost:3000/api/v1/content?page_url=${pageUrl}`,
  {
    headers: { 'X-API-Key': 'your-api-key' }
  }
);
const data = await response.json();
```

#### **Step 4: DOM Update**
```javascript
// Har element ko update karta hai
data.elements.forEach(element => {
  // Element find karo by data-cms-id
  const domElement = document.querySelector(`[data-cms-id="${element.cms_id}"]`);
  
  if (domElement) {
    // Text update
    if (element.text_content) {
      domElement.textContent = element.text_content;
    }
    
    // Image update
    if (element.image_src && domElement.tagName === 'IMG') {
      domElement.src = element.image_src;
    }
    
    // Styles update
    if (element.inline_styles) {
      domElement.setAttribute('style', element.inline_styles);
    }
  }
});
```

### **Advanced Features:**

#### **1. MutationObserver (SPA Support)**
```javascript
// DOM changes ko watch karta hai
const observer = new MutationObserver((mutations) => {
  // Agar naye elements add hue with data-cms-id
  // To unhe bhi update karo
});

observer.observe(document.body, {
  childList: true,
  subtree: true
});
```

#### **2. Route Change Detection**
```javascript
// SPA route changes detect karta hai
let lastUrl = getCurrentPageUrl();

setInterval(() => {
  const currentUrl = getCurrentPageUrl();
  if (currentUrl !== lastUrl) {
    lastUrl = currentUrl;
    loadPageContent(); // Naye page ka content load karo
  }
}, 500);

// Also listens to:
window.addEventListener('popstate', loadPageContent);
history.pushState = (original) => {
  return function(...args) {
    original.apply(this, args);
    loadPageContent();
  };
};
```

#### **3. Caching**
```javascript
// Har page ka content cache hota hai
const contentCache = {
  'https://example.com': { elements: [...] },
  'https://example.com/about': { elements: [...] }
};

// Agar cache mein hai to API call nahi hoti
if (contentCache[pageUrl]) {
  applyContent(contentCache[pageUrl]);
} else {
  fetchContent(pageUrl);
}
```

#### **4. Retry Logic**
```javascript
// Agar API fail ho to retry karta hai
async function fetchContent(url, attempt = 1) {
  try {
    return await fetch(url);
  } catch (error) {
    if (attempt < 3) {
      await sleep(1000);
      return fetchContent(url, attempt + 1);
    }
    throw error;
  }
}
```

#### **5. Custom Events**
```javascript
// Content update hone pe event dispatch hota hai
window.dispatchEvent(new CustomEvent('cms-content-updated', {
  detail: { updatedCount: 5, totalElements: 10 }
}));

// Website pe listen kar sakte ho
window.addEventListener('cms-content-updated', (event) => {
  console.log('Updated:', event.detail.updatedCount);
});
```

---

## 🗄️ Database Structure

### **MongoDB Database: `web_crawler`**

#### **Collection: websites**
```javascript
{
  _id: ObjectId("697c6be8b7880d4b15bb7219"),
  website_url: "https://example.com",
  api_key: "214f8e5716b2de7348bf2330212d3c500bcde2939d75d2c1945624cddc55400a",
  pages: [
    {
      page_url: "https://example.com",
      elements: [
        {
          cms_id: "550e8400-e29b-41d4-a716-446655440000",
          tag_name: "h1",
          text_content: "Example Domain",
          image_src: null,
          attributes: {},
          inline_styles: "",
          dom_order: 0
        },
        {
          cms_id: "7134777a-74e1-485a-9620-cd0c2d4ed539",
          tag_name: "p",
          text_content: "This domain is for use...",
          image_src: null,
          attributes: {},
          inline_styles: "",
          dom_order: 1
        }
      ],
      crawled_at: ISODate("2026-01-30T08:31:41.197Z"),
      status: "success",
      error_message: null
    }
  ],
  total_pages: 1,
  crawl_started: ISODate("2026-01-30T08:31:37.141Z"),
  crawl_completed: ISODate("2026-01-30T08:31:41.687Z"),
  status: "completed",
  created_at: ISODate("2026-01-30T08:00:00.000Z"),
  updated_at: ISODate("2026-01-30T08:31:41.687Z"),
  __v: 1
}
```

### **Data Flow:**

```
1. Crawl Start
   ↓
2. Website Document Create (status: "in_progress")
   ↓
3. Pages Crawl (one by one)
   ↓
4. Elements Extract & Inject cms_id
   ↓
5. Pages Array Mein Push
   ↓
6. Website Document Update (status: "completed")
```

---

## 🔄 Complete Workflow

### **Scenario: New Website Ko CMS Mein Add Karna**

#### **Step 1: Website Register**
```bash
POST http://localhost:3000/api/v1/websites
Body: { "url": "https://mywebsite.com" }

Response: { "api_key": "abc123..." }
```

**MongoDB:**
```javascript
// New document create
{ website_url: "https://mywebsite.com", api_key: "abc123...", pages: [] }
```

---

#### **Step 2: Website Crawl**
```bash
POST http://localhost:3000/api/crawl
Body: { "url": "https://mywebsite.com" }
```

**Process:**
1. Puppeteer browser launch
2. Website visit
3. DOM elements extract
4. data-cms-id inject
5. MongoDB mein save

**MongoDB After Crawl:**
```javascript
{
  website_url: "https://mywebsite.com",
  pages: [
    { page_url: "https://mywebsite.com", elements: [25 elements] },
    { page_url: "https://mywebsite.com/about", elements: [18 elements] }
  ],
  status: "completed"
}
```

---

#### **Step 3: Content Edit (Dashboard Se)**
```bash
PUT http://localhost:3000/api/v1/element/550e8400-e29b-41d4-a716-446655440000
Headers: X-API-Key: abc123...
Body: { "text_content": "New Heading from CMS" }
```

**MongoDB Update:**
```javascript
// Element find aur update
pages[0].elements[0].text_content = "New Heading from CMS"
```

---

#### **Step 4: SDK Add to Website**
```html
<!-- mywebsite.com/index.html -->
<h1 data-cms-id="550e8400-e29b-41d4-a716-446655440000">Old Heading</h1>

<script>
  window.CMS_CONFIG = {
    apiUrl: 'http://localhost:3000',
    apiKey: 'abc123...'
  };
</script>
<script src="http://localhost:3000/sdk/cms-sdk.min.js"></script>
```

---

#### **Step 5: Website Open**
```
User opens: https://mywebsite.com
  ↓
SDK loads
  ↓
SDK calls: GET /api/v1/content?page_url=https://mywebsite.com
  ↓
Response: { elements: [...] }
  ↓
SDK updates DOM:
<h1 data-cms-id="550e8400...">New Heading from CMS</h1>
```

---

## 📡 API Reference

### **Base URLs:**
- Backend: `http://localhost:3000`
- Frontend Dashboard: `http://localhost:3001` (Module 4)
- MongoDB: `mongodb://localhost:27017/web_crawler`

### **All Endpoints:**

| Method | Endpoint | Auth | Purpose |
|--------|----------|------|---------|
| POST | `/api/crawl` | No | Start website crawl |
| GET | `/api/status/:url` | No | Check crawl status |
| GET | `/api/data/:url` | No | Get crawled data |
| POST | `/api/v1/websites` | No | Register website |
| GET | `/api/v1/websites` | No | List all websites |
| GET | `/api/v1/pages` | Yes | Get pages |
| GET | `/api/v1/content` | Yes | Get page content |
| PUT | `/api/v1/element/:id` | Yes | Update element |
| POST | `/api/v1/image-upload` | Yes | Upload image |
| GET | `/api/v1/stats` | Yes | Get statistics |
| DELETE | `/api/v1/website` | Yes | Delete website |
| GET | `/sdk/cms-sdk.js` | No | Get SDK (full) |
| GET | `/sdk/cms-sdk.min.js` | No | Get SDK (minified) |

---

## 🎯 Module 4: Admin Dashboard

### **Purpose:**
React-based dashboard for content management.

### **Files:**
```
dashboard/
├── public/
│   └── index.html
├── src/
│   ├── api/
│   │   └── axios.js              # API client with interceptors
│   ├── components/
│   │   └── Sidebar.js            # Navigation sidebar
│   ├── pages/
│   │   ├── Login.js              # Login with website URL
│   │   ├── Dashboard.js          # Statistics dashboard
│   │   ├── WebsiteList.js        # List all websites
│   │   ├── PageList.js           # List pages per website
│   │   └── ElementEditor.js      # Edit content inline
│   ├── App.js                    # Main app with routing
│   ├── index.js                  # Entry point
│   └── index.css                 # Tailwind CSS
├── package.json
├── tailwind.config.js
└── README.md
```

### **Features:**
✅ Login with website URL (auto-register)
✅ Dashboard with statistics
✅ Website list with pagination
✅ Page list per website
✅ Element editor with inline editing
✅ Image upload
✅ Live preview iframe
✅ Toast notifications
✅ Responsive design
✅ Sidebar navigation

### **Tech Stack:**
- React 18
- React Router v6
- Axios
- Tailwind CSS
- React Toastify

### **URLs:**
- Frontend: `http://localhost:3001`
- Backend API: `http://localhost:3000/api/v1`

### **Setup:**
```bash
cd dashboard
npm install
npm start
```

### **How It Works:**

#### **1. Login Flow**
```javascript
// User enters website URL
POST /api/v1/websites
Body: { url: "https://example.com" }

// Response with API key
{ api_key: "abc123..." }

// Store in localStorage
localStorage.setItem('cms_api_key', api_key);
localStorage.setItem('cms_token', 'dummy-token');
```

#### **2. Dashboard**
```javascript
// Fetch statistics
GET /api/v1/stats
Headers: X-API-Key: abc123...

// Display:
- Total pages
- Successful pages
- Failed pages
- Total elements
- Website info
```

#### **3. Website List**
```javascript
// Fetch all websites
GET /api/v1/websites?page=1&limit=10

// Display cards with:
- Website URL
- Status badge
- Total pages
- Created date
- "View Pages" button
```

#### **4. Page List**
```javascript
// Fetch pages for website
GET /api/v1/pages?website_id=697c6be8b7880d4b15bb7219
Headers: X-API-Key: abc123...

// Display list with:
- Page URL
- Status badge
- Element count
- Crawled date
- "Edit Content" button
```

#### **5. Element Editor**
```javascript
// Fetch page elements
GET /api/v1/content?page_url=https://example.com
Headers: X-API-Key: abc123...

// Display:
- Elements list (left side)
- Editor panel (right side)
- Live preview iframe (bottom)

// Edit element
PUT /api/v1/element/cms-id
Headers: X-API-Key: abc123...
Body: {
  text_content: "New text",
  inline_styles: "color: red;"
}

// Upload image
POST /api/v1/image-upload
Headers: X-API-Key: abc123...
Form Data: image=file.jpg
```

### **Components:**

#### **Sidebar.js**
- Navigation links
- Active route highlighting
- Logout button

#### **Login.js**
- Website URL input
- Auto-register/login
- Stores API key in localStorage

#### **Dashboard.js**
- Statistics cards
- Website information
- Link to website list

#### **WebsiteList.js**
- Grid of website cards
- Status badges
- Pagination support

#### **PageList.js**
- List of pages
- Status indicators
- Element counts
- Edit buttons

#### **ElementEditor.js**
- Two-column layout
- Elements list (left)
- Editor panel (right)
- Inline text editing
- Image upload
- Style editing
- Live preview iframe
- Save/Cancel buttons
- Toast notifications

### **API Integration:**

```javascript
// axios.js - API client
import axios from 'axios';

const axiosInstance = axios.create({
  baseURL: 'http://localhost:3000/api/v1'
});

// Add API key to all requests
axiosInstance.interceptors.request.use((config) => {
  const apiKey = localStorage.getItem('cms_api_key');
  if (apiKey) {
    config.headers['X-API-Key'] = apiKey;
  }
  return config;
});
```

### **Routing:**

```javascript
// App.js routes
<Routes>
  <Route path="/" element={<Dashboard />} />
  <Route path="/websites" element={<WebsiteList />} />
  <Route path="/pages/:websiteId" element={<PageList />} />
  <Route path="/editor/:websiteId/:pageUrl" element={<ElementEditor />} />
</Routes>
```

### **State Management:**

```javascript
// Simple useState for local state
const [elements, setElements] = useState([]);
const [loading, setLoading] = useState(true);
const [editingElement, setEditingElement] = useState(null);

// localStorage for persistence
localStorage.setItem('cms_api_key', apiKey);
localStorage.setItem('cms_token', token);
```

### **Styling:**

```css
/* Tailwind CSS utility classes */
- bg-blue-600 (background)
- text-white (text color)
- p-6 (padding)
- rounded-lg (border radius)
- shadow (box shadow)
- hover:bg-blue-700 (hover state)
- transition (smooth transitions)
```

---

## ✅ All 4 Modules COMPLETE!

1. ✅ **Module 1:** Crawler & DOM Extractor
2. ✅ **Module 2:** CMS REST APIs  
3. ✅ **Module 3:** JavaScript SDK
4. ✅ **Module 4:** Admin Dashboard

**Complete Headless CMS System Ready!** 🚀

---

## 📊 Summary

### **Modules:**
1. ✅ **Crawler** - Websites crawl karta hai
2. ✅ **CMS APIs** - Content manage karne ke APIs
3. ✅ **SDK** - Website pe content inject karta hai
4. ⏳ **Dashboard** - Admin interface (Next)

### **Ports:**
- Backend: 3000
- MongoDB: 27017
- Dashboard: 3001 (Next)

### **Key Concepts:**
- **data-cms-id**: Unique identifier har element ke liye
- **API Key**: Website authentication ke liye
- **Caching**: Performance ke liye
- **MutationObserver**: SPA support ke liye

---

**System ready hai! Ab Dashboard banate hain.** 🚀
