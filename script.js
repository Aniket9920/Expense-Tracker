// script.js – Main application logic for Expense Tracker (module)
// ---------------------------------------------------------------
// This file is loaded as a ES module (type="module") from index.html.
// It imports dataModel.js which provides all persistence helpers.

import {
  addUser,
  findUserByEmail,
  setCurrentSession,
  clearSession,
  getCurrentSession,
  addExpense,
  updateExpense,
  deleteExpense,
  getUserExpenses,
  addMember,
  getUserMembers,
  addGroup,
  getUserGroups,
  setBudget,
  getBudgetForMonth,
  processRecurrings,
  addSettlement,
  getGroupSettlements
} from './dataModel.js';

// ---------------------------------------------------------------
// Global state (in‑memory cache for the current session)
let currentUser = null;
let users = [];

// Simple hash – demo only (SHA‑256 via SubtleCrypto would be async, so we use a quick XOR hash)
function hashPasswordSimple(str) {
  // Not secure – demo only
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0; // Convert to 32‑bit integer
  }
  return hash.toString();
}

// ---------------------------------------------------------------
// INITIALISATION
function initApp() {
  // Load any persisted users (legacy key) – migrate to new data model if needed
  const legacy = localStorage.getItem('expTracker_v3_users');
  if (legacy) {
    try {
      const legacyUsers = JSON.parse(legacy);
      legacyUsers.forEach(u => {
        const exists = findUserByEmail(u.email);
        if (!exists) {
          const pwdHash = u.passwordHash || hashPasswordSimple(u.password || '');
          addUser({ id: crypto.randomUUID(), name: u.name, email: u.email, passwordHash: pwdHash, createdAt: u.createdAt || new Date().toISOString() });
        }
      });
    } catch (e) {
      console.error('Failed to migrate legacy users', e);
    }
    localStorage.removeItem('expTracker_v3_users');
  }

  // Load users list for quick lookup (small number, acceptable)
  users = loadAllUsers();

  // Check session persistence
  const sess = getCurrentSession();
  if (sess) {
    const usr = findUserByEmail(sess.email);
    if (usr) {
      currentUser = usr;
      enterApplication();
      return;
    }
  }

  // No session – auto-login demo user
  if (!users.length) {
    const demo = { id: crypto.randomUUID(), name: 'Demo User', email: 'demo@tracker.com', passwordHash: hashPasswordSimple('demo'), createdAt: new Date().toISOString() };
    addUser(demo);
    users = loadAllUsers();
  }
  currentUser = users[0];
  enterApplication();
}

function loadAllUsers() {
  const data = JSON.parse(localStorage.getItem('expTracker_v3_data')) || { users: [] };
  return data.users;
}

// ---------------------------------------------------------------
// AUTH UI HELPERS
function showLoginScreen() {
  document.getElementById('loginScreen').classList.remove('hidden');
  document.getElementById('appContainer').classList.add('hidden');
  // Reset fields
  document.getElementById('loginEmail').value = '';
  document.getElementById('loginPassword').value = '';
  document.getElementById('loginError').textContent = '';
  document.getElementById('loginSuccessMsg').textContent = '';
  document.getElementById('rememberMe').checked = false;
  // Ensure correct card is visible
  document.getElementById('loginCard').classList.remove('hidden');
  document.getElementById('registerCard').classList.add('hidden');
  document.getElementById('otpCard').classList.add('hidden');
}

function enterApplication() {
  document.getElementById('loginScreen').classList.add('hidden');
  document.getElementById('appContainer').classList.remove('hidden');
  // Update sidebar user info
  document.getElementById('displayUserName').textContent = currentUser.name;
  document.getElementById('displayUserEmail').textContent = currentUser.email;
  // Load dashboard data
  refreshDashboard();
  // Load other sections (transactions, members, groups, etc.) – placeholders for now
  loadTransactionSection();
  loadMembersSection();
  loadGroupsSection();
  loadBudgetsSection();
  loadReportsSection();
  loadSettingsSection();
}

function handleLogin() {
  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;
  const rememberMe = document.getElementById('rememberMe').checked;
  const errorEl = document.getElementById('loginError');
  errorEl.textContent = '';

  if (!email) { errorEl.textContent = 'Please enter your email address.'; return; }
  if (!password) { errorEl.textContent = 'Please enter your password.'; return; }

  let user = findUserByEmail(email);
  // Demo credentials fallback – create a demo user on first login
  if (!user && email.toLowerCase() === 'admin@tracker.com' && password === 'password123') {
    user = { id: crypto.randomUUID(), name: 'Demo Admin', email, passwordHash: hashPasswordSimple(password), createdAt: new Date().toISOString() };
    addUser(user);
    users = loadAllUsers(); // refresh cache
  }

  if (!user) { errorEl.textContent = 'Invalid email address or user not registered.'; return; }
  const hashed = hashPasswordSimple(password);
  if (user.passwordHash !== hashed) { errorEl.textContent = 'Incorrect password. Please try again.'; return; }

  currentUser = user;
  if (rememberMe) setCurrentSession(user);
  else clearSession();
  enterApplication();
}

function handleRegister() {
  const name = document.getElementById('regName').value.trim();
  const email = document.getElementById('regEmail').value.trim();
  const password = document.getElementById('regPassword').value;
  const confirmPassword = document.getElementById('regConfirmPassword').value;
  const errorEl = document.getElementById('registerError');
  errorEl.textContent = '';

  if (!name) { errorEl.textContent = 'Please enter your full name.'; return; }
  if (!email || !email.includes('@')) { errorEl.textContent = 'Please enter a valid email address.'; return; }
  if (password.length < 6) { errorEl.textContent = 'Password must be at least 6 characters.'; return; }
  if (password !== confirmPassword) { errorEl.textContent = 'Passwords do not match.'; return; }
  if (findUserByEmail(email)) { errorEl.textContent = 'An account with this email already exists. Please login.'; return; }

  const newUser = { id: crypto.randomUUID(), name, email, passwordHash: hashPasswordSimple(password), createdAt: new Date().toISOString() };
  addUser(newUser);
  // Refresh in‑memory users array
  users = loadAllUsers();
  currentUser = newUser;
  setCurrentSession(newUser);
  enterApplication();
}

function handleLogout() {
  clearSession();
  currentUser = null;
  showLoginScreen();
}

// ---------------------------------------------------------------
// DASHBOARD LOGIC (simplified for now – will be expanded later)
function refreshDashboard() {
  // Guard if no user
  if (!currentUser) return;
  const expenses = getUserExpenses(currentUser.id);
  const total = expenses.reduce((sum, e) => sum + parseFloat(e.amount || 0), 0);
  document.getElementById('dashTotal').textContent = `₹${total.toFixed(2)}`;
  document.getElementById('dashTotalSubtext').textContent = `${expenses.length} transaction${expenses.length !== 1 ? 's' : ''}`;

  // Monthly budget – default 0 if not set
  const monthKey = new Date().toISOString().slice(0, 7); // YYYY-MM
  const budgetObj = getBudgetForMonth(currentUser.id, monthKey);
  const budget = budgetObj ? parseFloat(budgetObj.limit) : 0;
  document.getElementById('dashBudget').textContent = `₹${budget.toFixed(2)}`;
  const remaining = budget - total;
  document.getElementById('dashRemaining').textContent = `₹${remaining.toFixed(2)}`;
  document.getElementById('budgetBar').style.width = budget ? `${Math.min(100, (total / budget) * 100)}%` : '0%';
  document.getElementById('budgetPercent').textContent = budget ? `${Math.min(100, Math.round((total / budget) * 100))}%` : '0%';
  document.getElementById('budgetPercentBadge').textContent = budget ? `${Math.min(100, Math.round((total / budget) * 100))}% Used` : '0% Used';

  // Simple warnings
  const statusEl = document.getElementById('budgetStatus');
  if (budget && remaining < 0) {
    statusEl.textContent = 'You have exceeded your monthly budget!';
    statusEl.style.color = 'var(--accent-red)';
  } else if (budget && remaining <= budget * 0.2) {
    statusEl.textContent = 'Warning: Approaching budget limit.';
    statusEl.style.color = 'var(--accent-yellow)';
  } else {
    statusEl.textContent = 'You are comfortably within budget! 🎉';
    statusEl.style.color = 'var(--accent-green)';
  }

  // TODO: Populate other KPI cards, charts, insights, recent list, settlements, etc.
}

// ---------------------------------------------------------------
// PLACEHOLDER SECTION LOADERS (to be fleshed out later)
function loadTransactionSection() {
  // Populate filter dropdowns first
  populateFilterOptions();
  // Render the transaction table based on current filters
  renderTransactionTable();
}
  // For now just clear the list and show empty state
  const list = document.getElementById('recentExpensesList');
  if (list) list.innerHTML = '<p class="empty-state">No expenses yet. Click "Add Expense" to start.</p>';
}
function loadMembersSection() { /* TODO */ }
function loadGroupsSection() { /* TODO */ }
function loadBudgetsSection() { /* TODO */ }
function loadReportsSection() { /* TODO */ }
function loadSettingsSection() { /* TODO */ }

// ---------------------------------------------------------------
// UI helpers for auth screens
function showRegister() {
  // Show registration card, hide login card and OTP card
  document.getElementById('loginCard').classList.add('hidden');
  document.getElementById('registerCard').classList.remove('hidden');
  document.getElementById('otpCard').classList.add('hidden');
}

function showLogin() {
  // Show login card, hide registration and OTP cards
  document.getElementById('loginCard').classList.remove('hidden');
  document.getElementById('registerCard').classList.add('hidden');
  document.getElementById('otpCard').classList.add('hidden');
  // Clear any previous messages
  document.getElementById('loginError').textContent = '';
  document.getElementById('loginSuccessMsg').textContent = '';
}

function showOtpCard(email) {
  // For demo purposes we just display the simulated OTP card
  document.getElementById('loginCard').classList.add('hidden');
  document.getElementById('registerCard').classList.add('hidden');
  const otpCard = document.getElementById('otpCard');
  if (otpCard) {
    otpCard.classList.remove('hidden');
    // Set target email display
    const target = document.getElementById('otpTargetEmail');
    if (target) target.textContent = email;
    // Generate a demo OTP (fixed for demo)
    const otp = '123456';
    document.getElementById('otpCodeDisplay').textContent = otp;
  }
}

// Expose auth UI helpers globally
window.showRegister = showRegister;
window.showRegister = showRegister;
window.showLogin = showLogin;
window.showOtpCard = showOtpCard;

  const input = document.getElementById(fieldId);
  if (!input) return;
  const isPwd = input.type === 'password';
  input.type = isPwd ? 'text' : 'password';
  btn.textContent = isPwd ? '🙈' : '👁️';
}

function toggleSidebar() {
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebarOverlay');
  sidebar.classList.toggle('active');
  overlay.classList.toggle('active');
}

function navigateTo(section) {
  // Hide all sections
  document.querySelectorAll('.section').forEach(sec => sec.classList.remove('active'));
  // Show target
  const target = document.getElementById(`section-${section}`);
  if (target) target.classList.add('active');
  // Update active nav item
  document.querySelectorAll('.nav-item').forEach(btn => btn.classList.remove('active'));
  const navBtn = document.querySelector(`.nav-item[data-section="${section}"]`);
  if (navBtn) navBtn.classList.add('active');
}

function toggleTheme() {
  const html = document.documentElement;
  const isDark = html.getAttribute('data-theme') === 'dark';
  html.setAttribute('data-theme', isDark ? 'light' : 'dark');
  localStorage.setItem('expTracker_v3_theme', isDark ? 'light' : 'dark');
  // Update toggle button UI
  const icon = document.getElementById('themeToggleIcon');
  const text = document.getElementById('themeToggleText');
  if (icon && text) {
    icon.textContent = isDark ? '🌞' : '🌙';
    text.textContent = isDark ? 'Light Mode' : 'Dark Mode';
  }
}

// ---------------------------------------------------------------
// INITIALIZE APP ON DOM READY
window.addEventListener('DOMContentLoaded', () => {
  // Apply persisted theme
  const savedTheme = localStorage.getItem('expTracker_v3_theme');
  if (savedTheme) document.documentElement.setAttribute('data-theme', savedTheme);
  // Bind global handlers
  window.handleLogin = handleLogin;
  window.handleRegister = handleRegister;
  window.handleLogout = handleLogout;
  window.togglePasswordVisibility = togglePasswordVisibility;
  window.toggleSidebar = toggleSidebar;
  window.navigateTo = navigateTo;
  window.toggleTheme = toggleTheme;
// Expose member/group UI functions
window.openAddMemberModal = openAddMemberModal;
window.openGroupModal = openGroupModal;
window.handleDeleteMember = handleDeleteMember;
window.handleDeleteGroup = handleDeleteGroup;
window.renderMembersGrid = renderMembersGrid;
window.renderGroupsSection = renderGroupsSection;
window.closeMemberModal = closeMemberModal;
window.closeGroupModal = closeGroupModal;

  // Start app
  initApp();
});

// ---------------------------------------------------------------
// ==== EXPENSE MODAL HANDLERS ====
function openExpenseModal(editId = null) {
  // Reset form
  document.getElementById('expenseForm').reset();
  document.getElementById('expenseEditId').value = '';
  document.getElementById('expenseModalTitle').textContent = editId ? '✏️ Edit Expense' : '➕ Add New Expense';
  // Populate members dropdown (Paid By)
  populateMemberSelect();
  // Populate groups dropdown
  populateGroupSelect();
  // Reset split UI
  setSplitType('equal');
  // If editing, load data
  if (editId) {
    const expense = getUserExpenses(currentUser.id).find(e => e.id === editId);
    if (expense) {
      document.getElementById('expenseEditId').value = expense.id;
      document.getElementById('formExpDesc').value = expense.description;
      document.getElementById('formExpAmount').value = expense.amount;
      document.getElementById('formExpCategory').value = expense.category;
      document.getElementById('formExpDate').value = expense.date;
      document.getElementById('formExpGroup').value = expense.groupId || '';
      document.getElementById('formExpPaidBy').value = expense.payerId || '';
      if (expense.split && expense.split.type) setSplitType(expense.split.type);
    }
  }
  document.getElementById('expenseModal').classList.remove('hidden');
}

function closeExpenseModal() {
  document.getElementById('expenseModal').classList.add('hidden');
}

function populateMemberSelect() {
  const select = document.getElementById('formExpPaidBy');
  select.innerHTML = '';
  const members = getUserMembers(currentUser.id);
  const defaultOption = document.createElement('option');
  defaultOption.value = '';
  defaultOption.textContent = 'Select Payer';
  select.appendChild(defaultOption);
  members.forEach(m => {
    const opt = document.createElement('option');
    opt.value = m.id;
    opt.textContent = m.name;
    select.appendChild(opt);
  });
}

function populateGroupSelect() {
  const select = document.getElementById('formExpGroup');
  select.innerHTML = '';
  const groups = getUserGroups(currentUser.id);
  const optNone = document.createElement('option');
  optNone.value = '';
  optNone.textContent = 'Personal / No Group';
  select.appendChild(optNone);
  groups.forEach(g => {
    const opt = document.createElement('option');
    opt.value = g.id;
    opt.textContent = g.name;
    select.appendChild(opt);
  });
}

function setSplitType(type) {
  const equalTab = document.getElementById('splitTabEqual');
  const customTab = document.getElementById('splitTabCustom');
  const membersBox = document.getElementById('splitMembersList');
  const preview = document.getElementById('splitPreviewText');
  if (type === 'equal') {
    equalTab.classList.add('active');
    customTab.classList.remove('active');
    preview.textContent = 'Will be split equally among selected members.';
    // Generate checkboxes for members
    membersBox.innerHTML = '';
    const members = getUserMembers(currentUser.id);
    members.forEach(m => {
      const div = document.createElement('div');
      div.className = 'split-member-item';
      div.innerHTML = `<label><input type="checkbox" class="split-member-checkbox" data-member-id="${m.id}"> ${m.name}</label>`;
      membersBox.appendChild(div);
    });
  } else if (type === 'custom') {
    customTab.classList.add('active');
    equalTab.classList.remove('active');
    preview.textContent = 'Enter custom share for each selected member.';
    // Generate checkboxes + amount inputs
    membersBox.innerHTML = '';
    const members = getUserMembers(currentUser.id);
    members.forEach(m => {
      const div = document.createElement('div');
      div.className = 'split-member-item';
      div.innerHTML = `<label><input type="checkbox" class="split-member-checkbox" data-member-id="${m.id}"> ${m.name}</label> <input type="number" class="split-amount-input" data-member-id="${m.id}" min="0" step="0.01" placeholder="Amount" disabled>`;
      membersBox.appendChild(div);
    });
    // Enable amount inputs when checkbox checked
    membersBox.addEventListener('change', e => {
      if (e.target.classList.contains('split-member-checkbox')) {
        const amountInput = membersBox.querySelector(`.split-amount-input[data-member-id="${e.target.dataset.memberId}"]`);
        if (amountInput) amountInput.disabled = !e.target.checked;
      }
    });
  }
}

function calculateSplitShares() {
  // Placeholder for future validation logic.
}

function handleSaveExpense(event) {
  event.preventDefault();
  const id = document.getElementById('expenseEditId').value;
  const desc = document.getElementById('formExpDesc').value.trim();
  const amount = parseFloat(document.getElementById('formExpAmount').value);
  const category = document.getElementById('formExpCategory').value;
  const date = document.getElementById('formExpDate').value;
  const groupId = document.getElementById('formExpGroup').value || null;
  const payerId = document.getElementById('formExpPaidBy').value || null;

  // Basic validation
  if (!desc) { alert('Description required'); return; }
  if (!amount || amount <= 0) { alert('Enter a valid amount'); return; }
  if (!category) { alert('Select a category'); return; }
  if (!date) { alert('Select a date'); return; }
  if (!payerId) { alert('Select who paid'); return; }

  // Split handling (simplified)
  const splitType = document.getElementById('splitTabEqual').classList.contains('active') ? 'equal' : 'custom';
  let split = { type: splitType, members: [] };
  if (splitType === 'equal') {
    const checked = Array.from(document.querySelectorAll('.split-member-checkbox:checked'));
    const memberIds = checked.map(cb => cb.dataset.memberId);
    split.members = memberIds;
  } else {
    const rows = Array.from(document.querySelectorAll('.split-member-checkbox'));
    rows.forEach(cb => {
      if (cb.checked) {
        const memId = cb.dataset.memberId;
        const amt = parseFloat(document.querySelector(`.split-amount-input[data-member-id="${memId}"]`).value) || 0;
        split.members.push({ memberId: memId, amount: amt });
      }
    });
  }

  const expenseObj = {
    id: id || crypto.randomUUID(),
    userId: currentUser.id,
    description: desc,
    amount: amount,
    category,
    date,
    groupId,
    payerId,
    split
  };

  if (id) {
    updateExpense(expenseObj.id, expenseObj);
  } else {
    addExpense(expenseObj);
  }

  closeExpenseModal();
  refreshDashboard();
  loadTransactionSection();
}

// ==== TRANSACTION LIST RENDERING ====
function loadTransactionSection() {
  // Populate filter dropdowns first
  populateFilterOptions();
  // Render the transaction table based on current filters
  renderTransactionTable();
}
// ---------------------------------------------------------------
// TRANSACTION FILTERING & EXPORT (Phase 3)
// ---------------------------------------------------------------

/**
 * Populate filter dropdowns for Group, Member, Category, and Month.
 */
function populateFilterOptions() {
  if (!currentUser) return;
  // Group filter
  const groupSelect = document.getElementById('filterGroupSelect');
  if (groupSelect) {
    const groups = getUserGroups(currentUser.id);
    groupSelect.innerHTML = '<option value="">All Groups & Personal</option>';
    groups.forEach(g => {
      const opt = document.createElement('option');
      opt.value = g.id;
      opt.textContent = g.name;
      groupSelect.appendChild(opt);
    });
  }

  // Member filter
  const memberSelect = document.getElementById('filterMemberSelect');
  if (memberSelect) {
    const members = getUserMembers(currentUser.id);
    memberSelect.innerHTML = '<option value="">All Members</option>';
    members.forEach(m => {
      const opt = document.createElement('option');
      opt.value = m.id;
      opt.textContent = m.name;
      memberSelect.appendChild(opt);
    });
  }

  // Category filter (derived from existing expenses)
  const categorySelect = document.getElementById('filterCategorySelect');
  if (categorySelect) {
    const expenses = getUserExpenses(currentUser.id);
    const categories = [...new Set(expenses.map(e => e.category).filter(Boolean))];
    categorySelect.innerHTML = '<option value="">All Categories</option>';
    categories.forEach(cat => {
      const opt = document.createElement('option');
      opt.value = cat;
      opt.textContent = cat;
      categorySelect.appendChild(opt);
    });
  }

  // Month filter (YYYY-MM) derived from expense dates
  const monthSelect = document.getElementById('filterMonthSelect');
  if (monthSelect) {
    const expenses = getUserExpenses(currentUser.id);
    const months = [...new Set(expenses.map(e => e.date?.slice(0,7)).filter(Boolean))];
    monthSelect.innerHTML = '<option value="">All Months</option>';
    months.sort().reverse(); // newest first
    months.forEach(m => {
      const opt = document.createElement('option');
      opt.value = m;
      opt.textContent = m;
      monthSelect.appendChild(opt);
    });
  }
}

/**
 * Retrieve expenses filtered according to current UI filter values.
 */
function getFilteredExpenses() {
  if (!currentUser) return [];
  let expenses = getUserExpenses(currentUser.id);
  const searchText = document.getElementById('filterSearchText')?.value.trim().toLowerCase();
  const groupId = document.getElementById('filterGroupSelect')?.value;
  const memberId = document.getElementById('filterMemberSelect')?.value;
  const category = document.getElementById('filterCategorySelect')?.value;
  const month = document.getElementById('filterMonthSelect')?.value;
  const fromDate = document.getElementById('filterFromDate')?.value;
  const toDate = document.getElementById('filterToDate')?.value;

  if (searchText) {
    expenses = expenses.filter(e =>
      (e.description && e.description.toLowerCase().includes(searchText)) ||
      (e.id && e.id.toLowerCase().includes(searchText)) ||
      (e.amount && e.amount.toString().includes(searchText))
    );
  }
  if (groupId) expenses = expenses.filter(e => e.groupId === groupId);
  if (memberId) expenses = expenses.filter(e => e.payerId === memberId);
  if (category) expenses = expenses.filter(e => e.category === category);
  if (month) expenses = expenses.filter(e => e.date && e.date.startsWith(month));
  if (fromDate) expenses = expenses.filter(e => e.date && e.date >= fromDate);
  if (toDate) expenses = expenses.filter(e => e.date && e.date <= toDate);

  return expenses;
}

/**
 * Render the main transaction table based on filters and sorting.
 */
function renderTransactionTable() {
  if (!currentUser) return;
  const tbody = document.getElementById('expenseTableBody');
  const emptyState = document.getElementById('tableEmptyState');
  if (!tbody) return;

  let expenses = getFilteredExpenses();

  // Sorting
  const sortVal = document.getElementById('sortSelect')?.value;
  if (sortVal) {
    const [field, dir] = sortVal.split('-');
    expenses.sort((a, b) => {
      let compA, compB;
      switch (field) {
        case 'date':
          compA = new Date(a.date);
          compB = new Date(b.date);
          break;
        case 'amount':
          compA = parseFloat(a.amount);
          compB = parseFloat(b.amount);
          break;
        case 'category':
          compA = a.category?.toLowerCase();
          compB = b.category?.toLowerCase();
          break;
        default:
          compA = a.date;
          compB = b.date;
      }
      if (compA < compB) return dir === 'asc' ? -1 : 1;
      if (compA > compB) return dir === 'asc' ? 1 : -1;
      return 0;
    });
  }

  // Clear previous rows
  tbody.innerHTML = '';

  if (expenses.length === 0) {
    if (emptyState) emptyState.style.display = 'block';
    return;
  } else {
    if (emptyState) emptyState.style.display = 'none';
  }

  expenses.forEach(exp => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${exp.id}</td>
      <td>${exp.date}</td>
      <td>${exp.description}</td>
      <td>${exp.category || ''}</td>
      <td>${exp.groupId ? getUserGroups(currentUser.id).find(g => g.id === exp.groupId)?.name : ''}</td>
      <td>${exp.payerId ? getUserMembers(currentUser.id).find(m => m.id === exp.payerId)?.name : ''}</td>
      <td>${exp.split ? JSON.stringify(exp.split) : ''}</td>
      <td>₹${parseFloat(exp.amount).toFixed(2)}</td>
      <td>
        <button class="btn btn-sm btn-primary" onclick="openExpenseModal('${exp.id}')">Edit</button>
        <button class="btn btn-sm btn-danger" onclick="handleDeleteExpense('${exp.id}')">Delete</button>
      </td>
    `;
    tbody.appendChild(tr);
  });

  // Update quick result info
  const resultInfo = document.getElementById('searchResultInfo');
  if (resultInfo) {
    resultInfo.textContent = `${expenses.length} transaction${expenses.length !== 1 ? 's' : ''} displayed`;
  }
}

/**
 * Debounced filter change handler.
 */
let filterDebounceTimer = null;
function handleSearchFilter() {
  if (filterDebounceTimer) clearTimeout(filterDebounceTimer);
  filterDebounceTimer = setTimeout(() => {
    renderTransactionTable();
  }, 200);
}

/**
 * Reset all filters to default.
 */
function resetSearchFilters() {
  const ids = ['filterSearchText','filterGroupSelect','filterMemberSelect','filterCategorySelect','filterMonthSelect','filterFromDate','filterToDate'];
  ids.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      if (el.tagName === 'SELECT') el.selectedIndex = 0;
      else el.value = '';
    }
  });
  renderTransactionTable();
}

/**
 * Export currently filtered expenses to CSV.
 */
function exportExpensesCSV() {
  const expenses = getFilteredExpenses();
  if (expenses.length === 0) {
    alert('No expenses to export.');
    return;
  }
  const headers = ['ID','Date','Description','Category','Group','Paid By','Amount'];
  const rows = expenses.map(e => [
    e.id,
    e.date,
    e.description,
    e.category,
    e.groupId ? getUserGroups(currentUser.id).find(g => g.id === e.groupId)?.name : '',
    e.payerId ? getUserMembers(currentUser.id).find(m => m.id === e.payerId)?.name : '',
    e.amount
  ]);
  const csv = [headers, ...rows]
    .map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))
    .join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `expenses_${new Date().toISOString().slice(0,10)}.csv`;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

// Expose functions globally
window.populateFilterOptions = populateFilterOptions;
window.handleSearchFilter = handleSearchFilter;
window.resetSearchFilters = resetSearchFilters;
window.exportExpensesCSV = exportExpensesCSV;
}

function handleDeleteExpense(expenseId) {
  if (!confirm('Are you sure you want to delete this expense?')) return;
  deleteExpense(expenseId);
  refreshDashboard();
  loadTransactionSection();
}

// Export the new handlers to global scope
window.openExpenseModal = openExpenseModal;
window.closeExpenseModal = closeExpenseModal;
window.handleSaveExpense = handleSaveExpense;
window.handleDeleteExpense = handleDeleteExpense;
window.setSplitType = setSplitType;
window.calculateSplitShares = calculateSplitShares;
window.handleGroupChangeInExpenseForm = function() {};

// ==== INITIAL LOAD OF TRANSACTIONS AFTER APP START ====
function afterAppStart() {
  loadTransactionSection();
}

// Extend initApp to call afterAppStart
const _originalInitApp = initApp;
initApp = function() {
  _originalInitApp();
  afterAppStart();
};

// ==== END OF EXPENSE MANAGEMENT IMPLEMENTATION ====

// Note: Remaining features (charts, reports, etc.) will be added in later phases.
