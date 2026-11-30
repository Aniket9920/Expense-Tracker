// dataModel.js – Handles all localStorage persistence and CRUD helpers for the Expense Tracker app
// ---------------------------------------------------------------
// Root storage key
const STORAGE_KEY = 'expTracker_v3_data';

// Initialize the data structure if not present
function initData() {
  const empty = {
    users: [],
    expenses: [],
    members: [],
    groups: [],
    budgets: [],
    recurrings: [],
    settlements: []
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(empty));
  return empty;
}

function loadData() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return initData();
  try {
    return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to parse stored data, resetting.', e);
    return initData();
  }
}

function saveData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

// ---------- CRUD Helpers ---------- //
// Users
function addUser(user) {
  const data = loadData();
  data.users.push(user);
  saveData(data);
}

function updateUser(id, updates) {
  const data = loadData();
  const idx = data.users.findIndex(u => u.id === id);
  if (idx !== -1) {
    data.users[idx] = { ...data.users[idx], ...updates };
    saveData(data);
  }
}

function findUserByEmail(email) {
  const data = loadData();
  return data.users.find(u => u.email.toLowerCase() === email.toLowerCase());
}

// Expenses
function addExpense(expense) {
  const data = loadData();
  data.expenses.push(expense);
  saveData(data);
}

function updateExpense(id, updates) {
  const data = loadData();
  const idx = data.expenses.findIndex(e => e.id === id);
  if (idx !== -1) {
    data.expenses[idx] = { ...data.expenses[idx], ...updates };
    saveData(data);
  }
}

function deleteExpense(id) {
  const data = loadData();
  data.expenses = data.expenses.filter(e => e.id !== id);
  saveData(data);
}

function getUserExpenses(userId) {
  const data = loadData();
  return data.expenses.filter(e => e.userId === userId);
}

// Members
function addMember(member) {
  const data = loadData();
  data.members.push(member);
  saveData(data);
}

function updateMember(id, updates) {
  const data = loadData();
  const idx = data.members.findIndex(m => m.id === id);
  if (idx !== -1) {
    data.members[idx] = { ...data.members[idx], ...updates };
    saveData(data);
  }
}

function deleteMember(id) {
  const data = loadData();
  data.members = data.members.filter(m => m.id !== id);
  // Also remove member from any groups and settlements
  data.groups.forEach(g => {
    g.memberIds = g.memberIds.filter(mid => mid !== id);
  });
  data.settlements = data.settlements.filter(s => s.fromMemberId !== id && s.toMemberId !== id);
  saveData(data);
}

function getUserMembers(userId) {
  const data = loadData();
  return data.members.filter(m => m.userId === userId);
}

// Groups
function addGroup(group) {
  const data = loadData();
  data.groups.push(group);
  saveData(data);
}

function updateGroup(id, updates) {
  const data = loadData();
  const idx = data.groups.findIndex(g => g.id === id);
  if (idx !== -1) {
    data.groups[idx] = { ...data.groups[idx], ...updates };
    saveData(data);
  }
}

function deleteGroup(id) {
  const data = loadData();
  data.groups = data.groups.filter(g => g.id !== id);
  // Remove group reference from expenses
  data.expenses = data.expenses.map(e => (e.groupId === id ? { ...e, groupId: null } : e));
  saveData(data);
}

function getUserGroups(userId) {
  const data = loadData();
  return data.groups.filter(g => g.userId === userId);
}

// Budgets
function getBudgetForMonth(userId, month) {
  const data = loadData();
  return data.budgets.find(b => b.userId === userId && b.month === month);
}

function setBudget(budgetObj) {
  const data = loadData();
  const existingIdx = data.budgets.findIndex(b => b.userId === budgetObj.userId && b.month === budgetObj.month);
  if (existingIdx !== -1) {
    data.budgets[existingIdx] = { ...data.budgets[existingIdx], ...budgetObj };
  } else {
    data.budgets.push(budgetObj);
  }
  saveData(data);
}

// Recurrings
function addRecurring(recurring) {
  const data = loadData();
  data.recurrings.push(recurring);
  saveData(data);
}

function processRecurrings() {
  const data = loadData();
  const today = new Date();
  data.recurrings.forEach(rec => {
    const next = new Date(rec.nextDue);
    if (next <= today) {
      // Clone expense template
      const newExp = { ...rec.templateExpense, id: crypto.randomUUID(), date: next.toISOString().split('T')[0] };
      data.expenses.push(newExp);
      // Advance nextDue according to frequency
      switch (rec.frequency) {
        case 'daily':
          next.setDate(next.getDate() + 1);
          break;
        case 'weekly':
          next.setDate(next.getDate() + 7);
          break;
        case 'monthly':
          next.setMonth(next.getMonth() + 1);
          break;
      }
      rec.nextDue = next.toISOString().split('T')[0];
    }
  });
  saveData(data);
}

// Settlements
function addSettlement(settlement) {
  const data = loadData();
  data.settlements.push(settlement);
  // Update member balances (simple approach – store balance on member objects)
  const fromMember = data.members.find(m => m.id === settlement.fromMemberId);
  const toMember = data.members.find(m => m.id === settlement.toMemberId);
  if (fromMember) fromMember.balance = (fromMember.balance || 0) - settlement.amount;
  if (toMember) toMember.balance = (toMember.balance || 0) + settlement.amount;
  saveData(data);
}

function getGroupSettlements(groupId) {
  const data = loadData();
  return data.settlements.filter(s => s.groupId === groupId);
}

// Session handling (simple; stored in localStorage under a separate key)
const SESSION_KEY = 'expTracker_v3_sessionUser';
function setCurrentSession(user) {
  localStorage.setItem(SESSION_KEY, JSON.stringify({ email: user.email, name: user.name }));
}
function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}
function getCurrentSession() {
  const raw = localStorage.getItem(SESSION_KEY);
  return raw ? JSON.parse(raw) : null;
}

export {
  loadData,
  saveData,
  addUser,
  updateUser,
  findUserByEmail,
  addExpense,
  updateExpense,
  deleteExpense,
  getUserExpenses,
  addMember,
  updateMember,
  deleteMember,
  getUserMembers,
  addGroup,
  updateGroup,
  deleteGroup,
  getUserGroups,
  getBudgetForMonth,
  setBudget,
  addRecurring,
  processRecurrings,
  addSettlement,
  getGroupSettlements,
  setCurrentSession,
  clearSession,
  getCurrentSession
};