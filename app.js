/* ═══════════════════════════════════════
   LEARNHUB — app.js
   All application logic: routing, auth,
   API calls, UI updates, helpers.
═══════════════════════════════════════ */

// ════════════════════════════════
// STATE
// ════════════════════════════════
const state = {
  user: null,
  courses: [],
  allCourses: [],
  currentFilter: 'all',
  searchQuery: ''
};

// ════════════════════════════════
// PAGE ROUTING
// ════════════════════════════════
function showPage(name) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById('page-' + name).classList.add('active');
  window.scrollTo(0, 0);

  if (name === 'dashboard') {
    updateDashboardUI();
    if (!state.allCourses.length) {
      fetchCourses().then(() => renderRecentCourses());
    } else {
      renderRecentCourses();
    }
  }
}

// ════════════════════════════════
// TOAST NOTIFICATIONS
// ════════════════════════════════
function toast(msg, type = 'success') {
  const el = document.createElement('div');
  el.className = `toast-msg toast-${type}`;
  el.textContent = msg;
  document.getElementById('toast').appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

// ════════════════════════════════
// AUTH — LOGIN
// ════════════════════════════════
async function handleLogin() {
  const email    = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;

  if (!email || !password) {
    toast('Please fill in all fields', 'error');
    return;
  }
  if (!isValidEmail(email)) {
    toast('Please enter a valid email', 'error');
    return;
  }

  const btn = document.getElementById('loginBtn');
  setLoading(btn, true);

  try {
    const res = await fetch('https://simple-crud-backend-6o49.onrender.com/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    const data = await res.json();

    if (res.ok) {
      state.user = data.user || { email, name: email.split('@')[0] };
      if (data.token) localStorage.setItem('lh_token', data.token);
      localStorage.setItem('lh_user', JSON.stringify(state.user));
      toast('Welcome back! 🎉');
      showPage('dashboard');
    } else {
      // Demo fallback: allow any 6+ char password
      if (password.length >= 6) {
        state.user = { email, name: email.split('@')[0] };
        localStorage.setItem('lh_user', JSON.stringify(state.user));
        toast('Welcome back! 🎉');
        showPage('dashboard');
      } else {
        toast(data.message || 'Invalid credentials', 'error');
      }
    }
  } catch {
    // Offline fallback
    if (email && password.length >= 6) {
      state.user = { email, name: email.split('@')[0] };
      localStorage.setItem('lh_user', JSON.stringify(state.user));
      toast('Signed in (demo mode)');
      showPage('dashboard');
    } else {
      toast('Login failed. Please try again.', 'error');
    }
  }

  setLoading(btn, false, 'Sign In');
}

// ════════════════════════════════
// AUTH — SIGN UP
// ════════════════════════════════
async function handleSignup() {
  const name     = document.getElementById('signupName').value.trim();
  const email    = document.getElementById('signupEmail').value.trim();
  const password = document.getElementById('signupPassword').value;
  const confirm  = document.getElementById('signupConfirm').value;

  if (!name || !email || !password || !confirm) {
    toast('Please fill in all fields', 'error');
    return;
  }
  if (!isValidEmail(email)) {
    toast('Please enter a valid email', 'error');
    return;
  }
  if (password.length < 6) {
    toast('Password must be at least 6 characters', 'error');
    return;
  }
  if (password !== confirm) {
    toast('Passwords do not match', 'error');
    return;
  }

  const btn = document.getElementById('signupBtn');
  setLoading(btn, true);

  try {
    const res = await fetch('https://simple-crud-backend-6o49.onrender.com/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password })
    });

    const data = await res.json();

    if (res.ok) {
      state.user = data.user || { email, name };
      localStorage.setItem('lh_user', JSON.stringify(state.user));
      toast('Account created! Welcome to LearnHub 🎉');
      showPage('dashboard');
    } else {
      toast(data.message || 'Registration failed', 'error');
    }
  } catch {
    // Offline fallback
    state.user = { email, name };
    localStorage.setItem('lh_user', JSON.stringify(state.user));
    toast('Account created (demo mode)! Welcome 🎉');
    showPage('dashboard');
  }

  setLoading(btn, false, 'Create Account');
}

// ════════════════════════════════
// AUTH — FORGOT PASSWORD
// ════════════════════════════════
async function handleReset() {
  const email = document.getElementById('resetEmail').value.trim();

  if (!email) {
    toast('Please enter your email', 'error');
    return;
  }
  if (!isValidEmail(email)) {
    toast('Please enter a valid email', 'error');
    return;
  }

  const btn = document.getElementById('resetBtn');
  setLoading(btn, true);

  try {
    await fetch('https://simple-crud-backend-6o49.onrender.com/auth/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });
  } catch {
    // Silently continue — always show success
  }

  setLoading(btn, false, 'Send Reset Link');
  document.getElementById('resetForm').style.display = 'none';
  document.getElementById('resetSuccess').classList.add('show');
}

// ════════════════════════════════
// AUTH — LOGOUT
// ════════════════════════════════
function handleLogout() {
  state.user = null;
  localStorage.removeItem('lh_token');
  localStorage.removeItem('lh_user');
  window.location.href = 'index.html';
}

// ════════════════════════════════
// DASHBOARD — UPDATE UI
// ════════════════════════════════
function updateDashboardUI() {
  if (!state.user) return;

  const name    = state.user.name || state.user.email?.split('@')[0] || 'User';
  const initial = name[0].toUpperCase();
  const el      = id => document.getElementById(id);

  el('sidebarName').textContent    = name;
  el('topbarName').textContent     = name;
  el('topbarEmail').textContent    = state.user.email || '';
  el('dashGreeting').textContent   = `Welcome back, ${name}! 👋`;
  el('sidebarDetailName').textContent = name;

  ['sidebarAvatar', 'topbarAvatar', 'sidebarDetailAvatar', 'detailTopAvatar'].forEach(id => {
    if (el(id)) el(id).textContent = initial;
  });
}

// ════════════════════════════════
// COURSES — DATA
// ════════════════════════════════
const COURSES_DATA = [
  { id: 1, title: 'The Complete Web Development Bootcamp', category: 'Web Development', price: 49.99, image: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=600&h=340&fit=crop', description: 'Learn HTML, CSS, JavaScript, React, Node.js and more. Build real-world projects and become a full-stack web developer from scratch.', instructor: 'Dr. Angela Yu', lessons: 65, hours: 55, rating: { rate: 4.8, count: 12450 } },
  { id: 2, title: 'Python for Data Science & Machine Learning', category: 'Data Science', price: 59.99, image: 'https://images.unsplash.com/photo-1526379095098-d400fd0bf935?w=600&h=340&fit=crop', description: 'Master Python, Pandas, NumPy, Matplotlib, Scikit-Learn, and TensorFlow. Analyze real datasets and build predictive models.', instructor: 'Jose Portilla', lessons: 42, hours: 38, rating: { rate: 4.7, count: 8920 } },
  { id: 3, title: 'iOS & Swift – The Complete App Development', category: 'Mobile Development', price: 54.99, image: 'https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?w=600&h=340&fit=crop', description: 'Build iOS apps using Swift and SwiftUI. Learn ARKit, CoreML, and publish your own apps to the App Store.', instructor: 'Chris Ching', lessons: 50, hours: 44, rating: { rate: 4.6, count: 5340 } },
  { id: 4, title: 'UI/UX Design Masterclass', category: 'Design', price: 39.99, image: 'https://images.unsplash.com/photo-1561070791-2526d30994b5?w=600&h=340&fit=crop', description: 'Learn user research, wireframing, prototyping in Figma, and design systems. Create stunning interfaces users love.', instructor: 'Daniel Scott', lessons: 35, hours: 28, rating: { rate: 4.9, count: 6780 } },
  { id: 5, title: 'AWS Certified Solutions Architect', category: 'Cloud Computing', price: 64.99, image: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=600&h=340&fit=crop', description: 'Prepare for the AWS SAA-C03 exam. Master EC2, S3, Lambda, VPC, and cloud architecture best practices.', instructor: 'Stephane Maarek', lessons: 48, hours: 42, rating: { rate: 4.8, count: 9120 } },
  { id: 6, title: 'React – The Complete Guide', category: 'Web Development', price: 44.99, image: 'https://images.unsplash.com/photo-1633356122102-3fe601e05bd2?w=600&h=340&fit=crop', description: 'Master React 19, Hooks, Redux, Next.js, and React Router. Build modern single-page applications from scratch.', instructor: 'Maximilian Schwarzmüller', lessons: 58, hours: 52, rating: { rate: 4.7, count: 11200 } },
  { id: 7, title: 'Cybersecurity Fundamentals', category: 'Cybersecurity', price: 69.99, image: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=600&h=340&fit=crop', description: 'Learn ethical hacking, penetration testing, network security, and vulnerability assessment. Protect systems from real threats.', instructor: 'Nathan House', lessons: 40, hours: 36, rating: { rate: 4.6, count: 4560 } },
  { id: 8, title: 'Machine Learning A-Z', category: 'Data Science', price: 54.99, image: 'https://images.unsplash.com/photo-1555949963-aa79dcee981c?w=600&h=340&fit=crop', description: 'Hands-on machine learning with Python and R. Build regression, classification, clustering, and deep learning models.', instructor: 'Kirill Eremenko', lessons: 44, hours: 40, rating: { rate: 4.5, count: 7890 } },
  { id: 9, title: 'Flutter & Dart – Complete Mobile Development', category: 'Mobile Development', price: 49.99, image: 'https://images.unsplash.com/photo-1551650975-87deedd944c3?w=600&h=340&fit=crop', description: 'Build beautiful cross-platform iOS and Android apps with Flutter. Master Dart, state management, and Firebase integration.', instructor: 'Andrea Bizzotto', lessons: 46, hours: 38, rating: { rate: 4.7, count: 5670 } },
  { id: 10, title: 'JavaScript Algorithms & Data Structures', category: 'Web Development', price: 34.99, image: 'https://images.unsplash.com/photo-1579468118864-1b9ea3c0db4a?w=600&h=340&fit=crop', description: 'Master algorithms, data structures, and problem-solving patterns. Ace technical interviews at top tech companies.', instructor: 'Colt Steele', lessons: 30, hours: 22, rating: { rate: 4.8, count: 8340 } },
  { id: 11, title: 'Docker & Kubernetes – The Practical Guide', category: 'Cloud Computing', price: 59.99, image: 'https://images.unsplash.com/photo-1667372393119-3d4c48d07fc9?w=600&h=340&fit=crop', description: 'Learn containerization with Docker and orchestration with Kubernetes. Deploy scalable microservices to the cloud.', instructor: 'Bret Fisher', lessons: 38, hours: 32, rating: { rate: 4.7, count: 5230 } },
  { id: 12, title: 'Digital Marketing Masterclass', category: 'Business', price: 44.99, image: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=600&h=340&fit=crop', description: 'Master SEO, social media marketing, Google Ads, email campaigns, and analytics. Grow any business online effectively.', instructor: 'Phil Ebiner', lessons: 36, hours: 30, rating: { rate: 4.5, count: 6450 } },
  { id: 13, title: 'Graphic Design Bootcamp', category: 'Design', price: 39.99, image: 'https://images.unsplash.com/photo-1626785774573-4b799315345d?w=600&h=340&fit=crop', description: 'Learn Adobe Photoshop, Illustrator, and InDesign. Create logos, social media graphics, posters, and brand identities.', instructor: 'Derrick Mitchell', lessons: 32, hours: 26, rating: { rate: 4.6, count: 4120 } },
  { id: 14, title: 'SQL & Database Management', category: 'Data Science', price: 29.99, image: 'https://images.unsplash.com/photo-1544383835-bda2bc66a55d?w=600&h=340&fit=crop', description: 'Master SQL queries, joins, subqueries, stored procedures, and database design. Work with MySQL, PostgreSQL, and MongoDB.', instructor: 'Mosh Hamedani', lessons: 28, hours: 20, rating: { rate: 4.8, count: 7650 } },
  { id: 15, title: 'Ethical Hacking & Penetration Testing', category: 'Cybersecurity', price: 74.99, image: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=600&h=340&fit=crop', description: 'Learn Kali Linux, Metasploit, Burp Suite, and Wireshark. Conduct professional penetration tests and security audits.', instructor: 'Zaid Sabih', lessons: 52, hours: 46, rating: { rate: 4.7, count: 5890 } },
  { id: 16, title: 'Project Management Professional (PMP)', category: 'Business', price: 49.99, image: 'https://images.unsplash.com/photo-1552664730-d307ca884978?w=600&h=340&fit=crop', description: 'Prepare for the PMP certification exam. Learn Agile, Scrum, Waterfall, risk management, and stakeholder communication.', instructor: 'Joseph Phillips', lessons: 34, hours: 28, rating: { rate: 4.6, count: 4890 } }
];

// ════════════════════════════════
// COURSES — FETCH ALL
// ════════════════════════════════
async function fetchCourses() {
  state.allCourses = COURSES_DATA;
  state.courses    = state.allCourses;
  renderCourses();
  return state.allCourses;
}

// ════════════════════════════════
// COURSES — RENDER GRID
// ════════════════════════════════
function renderCourses() {
  const grid    = document.getElementById('coursesGrid');
  const loading = document.getElementById('loadingGrid');

  let courses = state.allCourses;

  // Apply category filter
  if (state.currentFilter !== 'all') {
    courses = courses.filter(c =>
      c.category?.toLowerCase().includes(state.currentFilter)
    );
  }

  // Apply search filter
  if (state.searchQuery) {
    const q = state.searchQuery.toLowerCase();
    courses = courses.filter(c =>
      c.title?.toLowerCase().includes(q) ||
      c.description?.toLowerCase().includes(q)
    );
  }

  loading.style.display = 'none';
  grid.style.display    = 'grid';

  if (!courses.length) {
    grid.innerHTML = `
      <div style="grid-column:1/-1;text-align:center;padding:60px;color:var(--muted)">
        <div style="font-size:48px;margin-bottom:16px">🔍</div>
        <p>No courses found</p>
      </div>`;
    return;
  }

  grid.innerHTML = courses.map(c => `
    <div class="course-card" onclick="openCourse(${c.id})">
      <img
        class="course-img"
        src="${c.image}"
        alt="${c.title}"
        onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"
      />
      <div class="course-img-placeholder" style="display:none">${getCatEmoji(c.category)}</div>
      <div class="course-body">
        <div class="course-tag">${c.category || 'Course'}</div>
        <h3 class="course-title">${c.title}</h3>
        <p class="course-desc">${c.description}</p>
        <div class="course-meta">
          <span class="course-price">$${Number(c.price).toFixed(2)}</span>
          <span class="course-rating">⭐ ${c.rating?.rate || '4.5'} (${c.rating?.count || 0})</span>
        </div>
      </div>
    </div>
  `).join('');
}

// ════════════════════════════════
// COURSES — FILTER TABS
// ════════════════════════════════
function setFilter(btn, filter) {
  document.querySelectorAll('.filter-tab').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  state.currentFilter = filter;
  renderCourses();
}

// ════════════════════════════════
// COURSES — SEARCH
// ════════════════════════════════
function filterCourses(q) {
  state.searchQuery = q;
  renderCourses();
}

// ════════════════════════════════
// COURSE DETAIL — OPEN
// ════════════════════════════════
function openCourse(id) {
  showPage('detail');

  const c = state.allCourses.find(course => course.id === id);
  if (c) {
    renderDetail(c);
  } else {
    toast('Course not found', 'error');
  }
}

// ════════════════════════════════
// COURSE DETAIL — RENDER
// ════════════════════════════════
function renderDetail(c) {
  const content = document.getElementById('detailContent');
  const emoji   = getCatEmoji(c.category);

  content.innerHTML = `
    <div class="detail-back" onclick="showPage('dashboard')">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <polyline points="15 18 9 12 15 6"/>
      </svg>
      Back to Dashboard
    </div>
    <div class="detail-layout">
      <div>
        <img
          class="detail-img"
          src="${c.image}"
          alt="${c.title}"
          onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"
        />
        <div class="detail-img-placeholder" style="display:none">${emoji}</div>
        <div class="detail-meta-row">
          <span class="detail-badge detail-badge-cat">${c.category}</span>
          <span class="detail-badge detail-badge-rating">⭐ ${c.rating?.rate} (${c.rating?.count} reviews)</span>
        </div>
        <h1 class="detail-title">${c.title}</h1>
        <p class="detail-desc">${c.description}</p>
        <div class="detail-instructor">
          <span style="color:var(--muted);font-size:14px">Instructor:</span>
          <strong style="font-size:15px;margin-left:6px">${c.instructor || 'Expert Instructor'}</strong>
        </div>
        <div class="detail-course-stats" style="display:flex;gap:24px;margin-top:16px;margin-bottom:8px">
          <div style="font-size:14px;color:var(--muted)">📖 ${c.lessons || 0} Lessons</div>
          <div style="font-size:14px;color:var(--muted)">⏱ ${c.hours || 0}h Total</div>
        </div>
        <div class="detail-includes">
          <h3>What's Included</h3>
          <ul>
            <li>Full lifetime access to course materials</li>
            <li>Downloadable resources and exercises</li>
            <li>Certificate of completion</li>
            <li>Community forum access</li>
            <li>Mobile and desktop access</li>
            <li>30-day money-back guarantee</li>
          </ul>
        </div>
      </div>
      <div>
        <div class="detail-sidebar-card">
          <div class="detail-price">$${Number(c.price).toFixed(2)}</div>
          <div class="detail-btn-group">
            <button class="btn btn-primary btn-full btn-lg" onclick="toast('Enrolled successfully! 🎉')">
              🚀 Enroll Now
            </button>
            <button class="btn btn-outline btn-full" onclick="toast('Added to wishlist ❤️')">
              ❤️ Add to Wishlist
            </button>
          </div>
          <div class="detail-perks">
            <div class="detail-perk"><span style="color:var(--success)">✓</span> Full lifetime access</div>
            <div class="detail-perk"><span style="color:var(--success)">✓</span> Certificate of completion</div>
            <div class="detail-perk"><span style="color:var(--success)">✓</span> 30-day money-back</div>
            <div class="detail-perk"><span style="color:var(--success)">✓</span> Mobile & desktop access</div>
          </div>
          <div style="margin-top:20px;padding-top:20px;border-top:1px solid var(--border)">
            <div style="font-size:13px;color:var(--muted);margin-bottom:8px">Share this course</div>
            <div style="display:flex;gap:8px">
              <button class="btn btn-outline" style="flex:1;font-size:12px;padding:8px" onclick="toast('Link copied!')">
                📋 Copy Link
              </button>
              <button class="btn btn-outline" style="flex:1;font-size:12px;padding:8px" onclick="toast('Shared!')">
                ↗ Share
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>`;

  updateDashboardUI();
}

// ════════════════════════════════
// SIDEBAR NAVIGATION
// ════════════════════════════════
function showDashSection(section, el) {
  // Update sidebar active state
  document.querySelectorAll('#sidebar .sidebar-item').forEach(i => i.classList.remove('active'));
  if (el) el.classList.add('active');

  // Switch visible section
  document.querySelectorAll('.dash-section').forEach(s => s.classList.remove('active'));
  const target = document.getElementById('section-' + section);
  if (target) target.classList.add('active');

  // Scroll content area to top
  const contentArea = document.querySelector('#page-dashboard .content-area');
  if (contentArea) contentArea.scrollTop = 0;

  // Load courses if switching to courses section
  if (section === 'courses' && !state.courses.length) {
    fetchCourses();
  }

  // Update profile section with user data
  if (section === 'profile') {
    updateProfileUI();
  }

  // Load recent courses preview on dashboard
  if (section === 'dashboard' && state.allCourses.length) {
    renderRecentCourses();
  }

  // Close sidebar on mobile
  closeSidebar();
}

function setActiveNav(el) {
  document.querySelectorAll('#sidebar .sidebar-item').forEach(i => i.classList.remove('active'));
  el.classList.add('active');
}

function openSidebar() {
  document.getElementById('sidebar').classList.add('open');
  document.getElementById('sidebarOverlay').classList.add('show');
}

function openSidebarDetail() {
  document.getElementById('sidebarDetail').classList.add('open');
  document.getElementById('sidebarOverlay').classList.add('show');
}

function closeSidebar() {
  document.querySelectorAll('.sidebar').forEach(s => s.classList.remove('open'));
  document.getElementById('sidebarOverlay').classList.remove('show');
}

function toggleMobileMenu(el) {
  el.classList.toggle('open');
}

// ════════════════════════════════
// HELPERS
// ════════════════════════════════
function isValidEmail(e) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
}

function setLoading(btn, on, originalText) {
  if (on) {
    btn.disabled   = true;
    btn.innerHTML  = '<span class="spinner"></span>';
  } else {
    btn.disabled   = false;
    btn.textContent = originalText;
  }
}

function getCatEmoji(cat) {
  if (!cat) return '📦';
  const c = cat.toLowerCase();
  if (c.includes('web'))            return '🌐';
  if (c.includes('data'))           return '📊';
  if (c.includes('mobile'))         return '📱';
  if (c.includes('design'))         return '🎨';
  if (c.includes('cloud'))          return '☁️';
  if (c.includes('cyber'))          return '🔒';
  if (c.includes('business'))       return '💼';
  if (c.includes('electronic'))     return '💻';
  if (c.includes('jewel'))          return '💎';
  if (c.includes('men'))            return '👔';
  if (cat.includes('women'))      return '👗';
  return '🎓';
}

// ════════════════════════════════
// PROFILE — UPDATE UI
// ════════════════════════════════
function updateProfileUI() {
  if (!state.user) return;
  const name = state.user.name || state.user.email?.split('@')[0] || 'User';
  const email = state.user.email || '';
  const initial = name[0].toUpperCase();
  const el = id => document.getElementById(id);

  if (el('profileAvatar'))    el('profileAvatar').textContent = initial;
  if (el('profileName'))      el('profileName').textContent = name;
  if (el('profileEmail'))     el('profileEmail').textContent = email;
  if (el('profileNameInput')) el('profileNameInput').value = name;
  if (el('profileEmailInput'))el('profileEmailInput').value = email;
}

// ════════════════════════════════
// DASHBOARD — STAT CARD SECTIONS
// ════════════════════════════════
const COMPLETED_COURSE_IDS = [2, 4, 10, 14];
const CERTIFICATE_COURSE_IDS = [2, 4, 14];
const ENROLLED_COURSE_IDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 14];

const LEARNING_HOURS_DATA = [
  { course: 'The Complete Web Development Bootcamp', hours: 12, total: 55 },
  { course: 'Python for Data Science & Machine Learning', hours: 38, total: 38 },
  { course: 'UI/UX Design Masterclass', hours: 28, total: 28 },
  { course: 'JavaScript Algorithms & Data Structures', hours: 22, total: 22 },
  { course: 'SQL & Database Management', hours: 20, total: 20 },
  { course: 'React – The Complete Guide', hours: 8, total: 52 },
  { course: 'iOS & Swift – Complete App Development', hours: 5, total: 44 },
  { course: 'AWS Certified Solutions Architect', hours: 3, total: 42 },
];

const STAT_SECTIONS = ['enrolledCoursesSection', 'completedCoursesSection', 'certificatesSection', 'learningHoursSection'];

function hideStatSections() {
  STAT_SECTIONS.forEach(id => document.getElementById(id).style.display = 'none');
  document.getElementById('recentCoursesSection').style.display = 'block';
}

function showStatSection(sectionId) {
  STAT_SECTIONS.forEach(id => document.getElementById(id).style.display = 'none');
  document.getElementById('recentCoursesSection').style.display = 'none';
  document.getElementById(sectionId).style.display = 'block';
}

// ── Enrolled Courses ──
function showEnrolledCourses() {
  if (!state.allCourses.length) {
    fetchCourses().then(() => renderEnrolledCourses());
  } else {
    renderEnrolledCourses();
  }
  showStatSection('enrolledCoursesSection');
}

function renderEnrolledCourses() {
  const grid = document.getElementById('enrolledCoursesGrid');
  if (!grid) return;

  const enrolled = state.allCourses.filter(c => ENROLLED_COURSE_IDS.includes(c.id));
  grid.innerHTML = enrolled.map(c => {
    const isCompleted = COMPLETED_COURSE_IDS.includes(c.id);
    const badge = isCompleted
      ? `<span style="position:absolute;top:12px;right:12px;background:var(--success);color:#fff;font-size:11px;font-weight:700;padding:4px 10px;border-radius:100px">✓ Completed</span>`
      : `<span style="position:absolute;top:12px;right:12px;background:var(--accent);color:#000;font-size:11px;font-weight:700;padding:4px 10px;border-radius:100px">In Progress</span>`;
    return `
    <div class="course-card" onclick="openCourse(${c.id})">
      <div style="position:relative">
        <img class="course-img" src="${c.image}" alt="${c.title}"
          onerror="this.style.display='none';this.nextElementSibling.style.display='flex'" />
        <div class="course-img-placeholder" style="display:none">${getCatEmoji(c.category)}</div>
        ${badge}
      </div>
      <div class="course-body">
        <div class="course-tag">${c.category || 'Course'}</div>
        <h3 class="course-title">${c.title}</h3>
        <p class="course-desc">${c.description}</p>
        <div class="course-meta">
          <span class="course-price">$${Number(c.price).toFixed(2)}</span>
          <span class="course-rating">⭐ ${c.rating?.rate || '4.5'} (${c.rating?.count || 0})</span>
        </div>
      </div>
    </div>`;
  }).join('');
}

// ── Completed Courses ──
function showCompletedCourses() {
  if (!state.allCourses.length) {
    fetchCourses().then(() => renderCompletedCourses());
  } else {
    renderCompletedCourses();
  }
  showStatSection('completedCoursesSection');
}

function renderCompletedCourses() {
  const grid = document.getElementById('completedCoursesGrid');
  if (!grid) return;

  const completed = state.allCourses.filter(c => COMPLETED_COURSE_IDS.includes(c.id));
  grid.innerHTML = completed.map(c => `
    <div class="course-card" onclick="openCourse(${c.id})">
      <div style="position:relative">
        <img class="course-img" src="${c.image}" alt="${c.title}"
          onerror="this.style.display='none';this.nextElementSibling.style.display='flex'" />
        <div class="course-img-placeholder" style="display:none">${getCatEmoji(c.category)}</div>
        <span style="position:absolute;top:12px;right:12px;background:var(--success);color:#fff;font-size:11px;font-weight:700;padding:4px 10px;border-radius:100px">✓ Completed</span>
      </div>
      <div class="course-body">
        <div class="course-tag">${c.category || 'Course'}</div>
        <h3 class="course-title">${c.title}</h3>
        <p class="course-desc">${c.description}</p>
        <div class="course-meta">
          <span class="course-price">$${Number(c.price).toFixed(2)}</span>
          <span class="course-rating">⭐ ${c.rating?.rate || '4.5'} (${c.rating?.count || 0})</span>
        </div>
      </div>
    </div>
  `).join('');
}

// ── Certificates ──
function showCertificates() {
  renderCertificates();
  showStatSection('certificatesSection');
}

function renderCertificates() {
  const list = document.getElementById('certificatesList');
  if (!list) return;

  const certCourses = state.allCourses.length
    ? state.allCourses.filter(c => CERTIFICATE_COURSE_IDS.includes(c.id))
    : [
        { id: 2, title: 'Python for Data Science & Machine Learning', category: 'Data Science' },
        { id: 4, title: 'UI/UX Design Masterclass', category: 'Design' },
        { id: 14, title: 'SQL & Database Management', category: 'Data Science' }
      ];

  list.innerHTML = certCourses.map((c, i) => `
    <div class="card" style="display:flex;align-items:center;gap:20px;padding:20px 24px;margin-bottom:12px">
      <div style="width:52px;height:52px;border-radius:12px;background:linear-gradient(135deg, var(--accent), var(--accent2));display:flex;align-items:center;justify-content:center;font-size:24px;flex-shrink:0">🏆</div>
      <div style="flex:1">
        <h3 style="font-size:15px;font-weight:700;margin-bottom:4px">${c.title}</h3>
        <p style="font-size:13px;color:var(--muted)">${c.category} • Issued ${['Jan 15, 2026', 'Feb 22, 2026', 'Mar 10, 2026'][i]}</p>
      </div>
      <div style="display:flex;gap:8px">
        <button class="btn btn-outline" style="font-size:12px;padding:6px 14px" onclick="toast('Certificate downloaded! 📄')">Download</button>
        <button class="btn btn-primary" style="font-size:12px;padding:6px 14px" onclick="toast('Link copied! 🔗')">Share</button>
      </div>
    </div>
  `).join('');
}

// ── Learning Hours ──
function showLearningHours() {
  renderLearningHours();
  showStatSection('learningHoursSection');
}

function renderLearningHours() {
  const list = document.getElementById('learningHoursList');
  if (!list) return;

  const totalHours = LEARNING_HOURS_DATA.reduce((sum, d) => sum + d.hours, 0);

  list.innerHTML = `
    <div class="card" style="padding:24px;margin-bottom:20px;text-align:center">
      <div style="font-size:13px;color:var(--muted);margin-bottom:8px;text-transform:uppercase;letter-spacing:0.1em">Total Learning Time</div>
      <div style="font-family:'Syne',sans-serif;font-size:48px;font-weight:800;color:var(--accent)">${totalHours}h</div>
      <p style="font-size:14px;color:var(--muted);margin-top:8px">across ${LEARNING_HOURS_DATA.length} courses</p>
    </div>
    <h3 style="font-size:16px;font-weight:700;margin-bottom:16px">Hours per Course</h3>
    ${LEARNING_HOURS_DATA.map(d => {
      const pct = Math.round((d.hours / d.total) * 100);
      return `
      <div class="card" style="padding:16px 20px;margin-bottom:10px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
          <span style="font-size:14px;font-weight:600">${d.course}</span>
          <span style="font-size:13px;color:var(--muted)">${d.hours}h / ${d.total}h</span>
        </div>
        <div class="progress-bar-track">
          <div class="progress-bar-fill${pct === 100 ? ' complete' : ''}" style="width:${pct}%"></div>
        </div>
      </div>`;
    }).join('')}
  `;
}

// ════════════════════════════════
// MY PROGRESS — STAT CARD FILTERS
// ════════════════════════════════
const PROGRESS_DATA = [
  { icon: '💻', name: 'Web Development Bootcamp', done: 12, total: 24 },
  { icon: '🎨', name: 'UI/UX Design Fundamentals', done: 20, total: 20 },
  { icon: '📱', name: 'Mobile App Development', done: 5, total: 30 },
  { icon: '🐍', name: 'Python for Data Science', done: 15, total: 15 },
  { icon: '⚛️', name: 'React – The Complete Guide', done: 8, total: 58 },
  { icon: '☁️', name: 'AWS Certified Solutions Architect', done: 3, total: 48 },
  { icon: '🔒', name: 'Cybersecurity Fundamentals', done: 6, total: 40 },
  { icon: '📊', name: 'Machine Learning A-Z', done: 10, total: 44 },
  { icon: '🎯', name: 'JavaScript Algorithms & Data Structures', done: 30, total: 30 },
  { icon: '🐳', name: 'Docker & Kubernetes', done: 4, total: 38 },
  { icon: '💼', name: 'Digital Marketing Masterclass', done: 12, total: 36 },
  { icon: '📐', name: 'SQL & Database Management', done: 28, total: 28 },
];

function showProgressFilter(filter) {
  const detail = document.getElementById('progressDetailSection');
  const defaultC = document.getElementById('progressDefaultContent');
  const title = document.getElementById('progressDetailTitle');
  const content = document.getElementById('progressDetailContent');

  let items = PROGRESS_DATA;
  if (filter === 'completed') {
    items = PROGRESS_DATA.filter(d => d.done >= d.total);
    title.textContent = 'Completed Courses ✅';
  } else if (filter === 'inprogress') {
    items = PROGRESS_DATA.filter(d => d.done < d.total);
    title.textContent = 'In Progress Courses 🔄';
  } else if (filter === 'hours') {
    title.textContent = 'Learning Hours ⏱';
    const totalH = LEARNING_HOURS_DATA.reduce((s, d) => s + d.hours, 0);
    content.innerHTML = `
      <div class="card" style="padding:24px;margin-bottom:20px;text-align:center">
        <div style="font-size:13px;color:var(--muted);margin-bottom:8px;text-transform:uppercase;letter-spacing:0.1em">Total Learning Time</div>
        <div style="font-family:'Syne',sans-serif;font-size:48px;font-weight:800;color:var(--accent)">${totalH}h</div>
      </div>
      ${LEARNING_HOURS_DATA.map(d => {
        const pct = Math.round((d.hours / d.total) * 100);
        return `<div class="card" style="padding:16px 20px;margin-bottom:10px">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
            <span style="font-size:14px;font-weight:600">${d.course}</span>
            <span style="font-size:13px;color:var(--muted)">${d.hours}h / ${d.total}h</span>
          </div>
          <div class="progress-bar-track"><div class="progress-bar-fill${pct === 100 ? ' complete' : ''}" style="width:${pct}%"></div></div>
        </div>`;
      }).join('')}`;
    detail.style.display = 'block';
    defaultC.style.display = 'none';
    return;
  } else {
    title.textContent = 'All Enrolled Courses 📚';
  }

  content.innerHTML = `<div class="progress-list">${items.map(d => {
    const pct = Math.round((d.done / d.total) * 100);
    return `
    <div class="progress-item card">
      <div class="progress-item-header">
        <div class="progress-item-icon">${d.icon}</div>
        <div class="progress-item-info">
          <h3>${d.name}</h3>
          <p>${d.done} of ${d.total} lessons completed</p>
        </div>
        <span class="progress-pct">${pct}%</span>
      </div>
      <div class="progress-bar-track"><div class="progress-bar-fill${pct === 100 ? ' complete' : ''}" style="width:${pct}%"></div></div>
    </div>`;
  }).join('')}</div>`;

  detail.style.display = 'block';
  defaultC.style.display = 'none';
}

function hideProgressDetail() {
  document.getElementById('progressDetailSection').style.display = 'none';
  document.getElementById('progressDefaultContent').style.display = 'block';
}

// ════════════════════════════════
// ASSIGNMENTS — STAT CARD FILTERS
// ════════════════════════════════
const ALL_ASSIGNMENTS = [
  { name: 'Build a Landing Page', course: 'Web Development Bootcamp', status: 'pending', date: 'Due: Apr 5, 2026' },
  { name: 'Design a Mobile App Wireframe', course: 'UI/UX Design Fundamentals', status: 'pending', date: 'Due: Apr 8, 2026' },
  { name: 'Build a Flutter Todo App', course: 'Mobile App Development', status: 'pending', date: 'Due: Apr 15, 2026' },
  { name: 'Create a Docker Compose File', course: 'Docker & Kubernetes', status: 'pending', date: 'Due: Apr 20, 2026' },
  { name: 'SEO Audit Report', course: 'Digital Marketing Masterclass', status: 'pending', date: 'Due: Apr 22, 2026' },
  { name: 'Data Analysis with Pandas', course: 'Python for Data Science', status: 'submitted', date: 'Submitted: Mar 25, 2026' },
  { name: 'React State Management', course: 'React – The Complete Guide', status: 'submitted', date: 'Submitted: Mar 20, 2026' },
  { name: 'CSS Grid Layout', course: 'Web Development Bootcamp', status: 'submitted', date: 'Submitted: Mar 18, 2026' },
  { name: 'REST API Project', course: 'Web Development Bootcamp', status: 'graded', date: 'Grade: A+', grade: 'A+' },
  { name: 'Python Basics Quiz', course: 'Python for Data Science', status: 'graded', date: 'Grade: A', grade: 'A' },
  { name: 'SQL Joins Challenge', course: 'SQL & Database Management', status: 'graded', date: 'Grade: A+', grade: 'A+' },
  { name: 'Figma Prototype', course: 'UI/UX Design Fundamentals', status: 'graded', date: 'Grade: A', grade: 'A' },
  { name: 'Binary Search Implementation', course: 'JavaScript Algorithms', status: 'graded', date: 'Grade: A+', grade: 'A+' },
  { name: 'Neural Network Basics', course: 'Machine Learning A-Z', status: 'submitted', date: 'Submitted: Mar 22, 2026' },
  { name: 'AWS S3 Configuration', course: 'AWS Solutions Architect', status: 'submitted', date: 'Submitted: Mar 15, 2026' },
  { name: 'Marketing Campaign Plan', course: 'Digital Marketing Masterclass', status: 'submitted', date: 'Submitted: Mar 12, 2026' },
  { name: 'Responsive Design Project', course: 'Web Development Bootcamp', status: 'graded', date: 'Grade: B+', grade: 'B+' },
  { name: 'Database Schema Design', course: 'SQL & Database Management', status: 'graded', date: 'Grade: A', grade: 'A' },
  { name: 'SwiftUI Todo App', course: 'iOS & Swift Development', status: 'submitted', date: 'Submitted: Mar 10, 2026' },
  { name: 'Vulnerability Scan Report', course: 'Cybersecurity Fundamentals', status: 'submitted', date: 'Submitted: Mar 8, 2026' },
  { name: 'K-means Clustering Project', course: 'Machine Learning A-Z', status: 'graded', date: 'Grade: A', grade: 'A' },
  { name: 'Cloud Architecture Diagram', course: 'AWS Solutions Architect', status: 'submitted', date: 'Submitted: Mar 5, 2026' },
  { name: 'Network Security Audit', course: 'Cybersecurity Fundamentals', status: 'submitted', date: 'Submitted: Mar 2, 2026' },
];

function showAssignmentFilter(filter) {
  const detail = document.getElementById('assignmentDetailSection');
  const defaultC = document.getElementById('assignmentDefaultContent');
  const title = document.getElementById('assignmentDetailTitle');
  const content = document.getElementById('assignmentDetailContent');

  let items;
  if (filter === 'pending') {
    items = ALL_ASSIGNMENTS.filter(a => a.status === 'pending');
    title.textContent = 'Pending Assignments 📝';
  } else if (filter === 'submitted') {
    items = ALL_ASSIGNMENTS.filter(a => a.status === 'submitted');
    title.textContent = 'Submitted Assignments ✅';
  } else {
    items = ALL_ASSIGNMENTS.filter(a => a.status === 'graded');
    title.textContent = 'Graded Assignments ⭐';
  }

  const pillClass = { pending: 'pending-pill', submitted: 'submitted-pill', graded: 'graded-pill' };
  const pillLabel = { pending: 'Pending', submitted: 'Submitted', graded: 'Graded' };

  content.innerHTML = items.map(a => `
    <div class="assignment-item card">
      <div class="assignment-status ${a.status}"></div>
      <div class="assignment-info">
        <h3>${a.name}</h3>
        <p>${a.course}</p>
      </div>
      <div class="assignment-meta">
        <span class="assignment-due">${a.date}</span>
        <span class="badge-pill ${pillClass[a.status]}">${pillLabel[a.status]}</span>
      </div>
    </div>
  `).join('');

  detail.style.display = 'block';
  defaultC.style.display = 'none';
}

function hideAssignmentDetail() {
  document.getElementById('assignmentDetailSection').style.display = 'none';
  document.getElementById('assignmentDefaultContent').style.display = 'block';
}

// ════════════════════════════════
// DASHBOARD — RECENT COURSES
// ════════════════════════════════
function renderRecentCourses() {
  const grid = document.getElementById('recentCoursesGrid');
  if (!grid || !state.allCourses.length) return;

  const recent = state.allCourses.slice(0, 4);
  grid.innerHTML = recent.map(c => `
    <div class="course-card" onclick="openCourse(${c.id})">
      <img
        class="course-img"
        src="${c.image}"
        alt="${c.title}"
        onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"
      />
      <div class="course-img-placeholder" style="display:none">${getCatEmoji(c.category)}</div>
      <div class="course-body">
        <div class="course-tag">${c.category || 'Course'}</div>
        <h3 class="course-title">${c.title}</h3>
        <p class="course-desc">${c.description}</p>
        <div class="course-meta">
          <span class="course-price">$${Number(c.price).toFixed(2)}</span>
          <span class="course-rating">⭐ ${c.rating?.rate || '4.5'} (${c.rating?.count || 0})</span>
        </div>
      </div>
    </div>
  `).join('');
}

// ════════════════════════════════
// SMOOTH SCROLL (landing nav)
// ════════════════════════════════
document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener('click', e => {
    e.preventDefault();
    const target = document.querySelector(a.getAttribute('href'));
    if (target) target.scrollIntoView({ behavior: 'smooth' });
  });
});

// ════════════════════════════════
// ENTER KEY SUPPORT (auth forms)
// ════════════════════════════════
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter') return;
  const activePage = document.querySelector('.page.active')?.id;
  if (activePage === 'page-login')  handleLogin();
  if (activePage === 'page-signup') handleSignup();
  if (activePage === 'page-forgot') handleReset();
});

// ════════════════════════════════
// THEME — DARK / LIGHT MODE
// ════════════════════════════════
function toggleTheme() {
  const toggle = document.getElementById('darkModeToggle');
  if (toggle && !toggle.checked) {
    document.body.classList.add('light-mode');
    localStorage.setItem('lh_theme', 'light');
    toast('Switched to Light Mode ☀️');
  } else {
    document.body.classList.remove('light-mode');
    localStorage.setItem('lh_theme', 'dark');
    toast('Switched to Dark Mode 🌙');
  }
}

function loadTheme() {
  const saved = localStorage.getItem('lh_theme');
  const toggle = document.getElementById('darkModeToggle');
  if (saved === 'light') {
    document.body.classList.add('light-mode');
    if (toggle) toggle.checked = false;
  } else {
    document.body.classList.remove('light-mode');
    if (toggle) toggle.checked = true;
  }
}

loadTheme();

// ════════════════════════════════
// AUTO-LOGIN ON PAGE LOAD
// ════════════════════════════════
(function autoLogin() {
  const stored = localStorage.getItem('lh_user');
  if (stored && window.location.search.includes('dashboard')) {
    try {
      state.user = JSON.parse(stored);
      showPage('dashboard');
    } catch { }
  }
})();
