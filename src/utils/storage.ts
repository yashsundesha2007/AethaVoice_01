import { DEFAULT_RECURRING, INITIAL_ZERO_BUDGETS } from '../constants';
import type { Category, Transaction, UserData, UserProfile } from '../types';
import { getDateOffsetISO, toLocalDateString } from './dateUtils';

const SESSION_KEY = 'arthavoice_session_v1';
const ACCOUNTS_KEY = 'arthavoice_accounts_v1';
const DATA_KEY_PREFIX = 'arthavoice_data_v1_';

function buildSeedTransactions(): Transaction[] {
  const now = new Date();
  const dayOfWeek = now.getDay();
  const daysSinceMonday = (dayOfWeek + 6) % 7;
  const lastWeekMidOffset = -daysSinceMonday - 4; // Previous week Thursday
  const lastWeekEarlyOffset = -daysSinceMonday - 6; // Previous week Tuesday
  const prevMonthDate1 = toLocalDateString(new Date(now.getFullYear(), now.getMonth() - 1, 10));
  const prevMonthDate2 = toLocalDateString(new Date(now.getFullYear(), now.getMonth() - 1, 18));

  return [
    {
      id: 'seed-1',
      item: 'Dal Chawal & Roti',
      amount: 280,
      category: 'Food',
      date: getDateOffsetISO(-2, now),
      createdAt: new Date(now.getTime() - 2 * 86400000).toISOString(),
      source: 'manual',
    },
    {
      id: 'seed-2',
      item: 'Metro Card',
      amount: 200,
      category: 'Transport',
      date: getDateOffsetISO(-3, now),
      createdAt: new Date(now.getTime() - 3 * 86400000).toISOString(),
      source: 'manual',
    },
    {
      id: 'seed-3',
      item: 'Dawai (Pharmacy)',
      amount: 350,
      category: 'Medical',
      date: getDateOffsetISO(-4, now),
      createdAt: new Date(now.getTime() - 4 * 86400000).toISOString(),
      source: 'manual',
    },
    {
      id: 'seed-4',
      item: 'Doodh & Atta',
      amount: 240,
      category: 'Groceries',
      date: getDateOffsetISO(-5, now),
      createdAt: new Date(now.getTime() - 5 * 86400000).toISOString(),
      source: 'manual',
    },
    {
      id: 'seed-5',
      item: 'Mobile Recharge',
      amount: 299,
      category: 'Bills',
      date: getDateOffsetISO(-6, now),
      createdAt: new Date(now.getTime() - 6 * 86400000).toISOString(),
      source: 'recurring',
    },
    {
      id: 'seed-6',
      item: 'Rashan & Tel',
      amount: 650,
      category: 'Groceries',
      date: getDateOffsetISO(lastWeekMidOffset, now),
      createdAt: new Date(now.getTime() + lastWeekMidOffset * 86400000).toISOString(),
      source: 'manual',
    },
    {
      id: 'seed-7',
      item: 'Auto Riksha',
      amount: 120,
      category: 'Transport',
      date: getDateOffsetISO(lastWeekEarlyOffset, now),
      createdAt: new Date(now.getTime() + lastWeekEarlyOffset * 86400000).toISOString(),
      source: 'manual',
    },
    {
      id: 'seed-8',
      item: 'House Rent',
      amount: 8000,
      category: 'Bills',
      date: prevMonthDate1,
      createdAt: new Date(now.getFullYear(), now.getMonth() - 1, 10).toISOString(),
      source: 'recurring',
    },
    {
      id: 'seed-9',
      item: 'Bijli Bill',
      amount: 1150,
      category: 'Bills',
      date: prevMonthDate2,
      createdAt: new Date(now.getFullYear(), now.getMonth() - 1, 18).toISOString(),
      source: 'recurring',
    },
  ];
}

export function createInitialUserData(includeStarterWeek = false): UserData {
  return {
    transactions: includeStarterWeek ? buildSeedTransactions() : [],
    budgets: { ...INITIAL_ZERO_BUDGETS },
    recurring: DEFAULT_RECURRING.map((r) => ({ ...r })),
  };
}

function readAccounts(): Record<string, UserProfile> {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, UserProfile>;
  } catch {
    return {};
  }
}

function writeAccounts(accounts: Record<string, UserProfile>): void {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

export function getStoredSession(): UserProfile | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UserProfile;
    if (parsed.isGuest) {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveSession(profile: UserProfile | null): void {
  if (!profile) {
    localStorage.removeItem(SESSION_KEY);
  } else {
    localStorage.setItem(SESSION_KEY, JSON.stringify(profile));
  }
}

export function accountExistsByMobile(mobile: string): boolean {
  const cleanMobile = mobile.replace(/\D/g, '');
  if (cleanMobile.length !== 10) return false;
  return Boolean(readAccounts()[cleanMobile]);
}

export function getAccountSummaryByMobile(mobile: string): {
  exists: boolean;
  email?: string;
  name?: string;
} {
  const cleanMobile = mobile.replace(/\D/g, '');
  if (cleanMobile.length !== 10) return { exists: false };
  const acc = readAccounts()[cleanMobile];
  if (!acc) return { exists: false };
  return {
    exists: true,
    email: acc.email,
    name: acc.name,
  };
}

export function resetAccountPin(
  mobile: string,
  newPin: string,
  email?: string,
): { ok: true; user: UserProfile } | { ok: false; error: string } {
  const cleanMobile = mobile.replace(/\D/g, '');
  const cleanPin = newPin.replace(/\D/g, '');
  const cleanEmail = email?.trim().toLowerCase();

  if (cleanMobile.length !== 10) {
    return { ok: false, error: 'Please enter a valid 10-digit registered mobile number.' };
  }
  if (cleanPin.length !== 4) {
    return { ok: false, error: 'New PIN must be exactly 4 digits.' };
  }

  const accounts = readAccounts();
  const existing = accounts[cleanMobile];
  if (!existing) {
    return { ok: false, error: 'No account found with this mobile number.' };
  }

  if (existing.email && cleanEmail && existing.email.toLowerCase() !== cleanEmail) {
    return {
      ok: false,
      error: 'Email does not match the registered email for this mobile number.',
    };
  }

  const updated: UserProfile = {
    ...existing,
    pin: cleanPin,
    email: existing.email || cleanEmail || undefined,
  };
  accounts[cleanMobile] = updated;
  writeAccounts(accounts);
  return { ok: true, user: updated };
}

export function updateUserProfile(
  currentMobile: string,
  updates: { name: string; email?: string; mobile: string },
): { ok: true; profile: UserProfile } | { ok: false; error: string } {
  const oldMobile = currentMobile.replace(/\D/g, '');
  const nextMobile = updates.mobile.replace(/\D/g, '');
  const nextName = updates.name.trim();
  const nextEmail = updates.email?.trim().toLowerCase() || '';

  if (nextName.length < 2) {
    return { ok: false, error: 'Name must be at least 2 characters.' };
  }
  if (nextMobile.length !== 10) {
    return { ok: false, error: 'Please enter a valid 10-digit mobile number.' };
  }
  if (nextEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(nextEmail)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }

  const accounts = readAccounts();
  const existing = accounts[oldMobile];
  if (!existing) {
    return { ok: false, error: 'Account record not found.' };
  }

  if (nextMobile !== oldMobile && accounts[nextMobile]) {
    return {
      ok: false,
      error: 'Another account already uses this 10-digit mobile number.',
    };
  }

  const nextId = nextMobile === oldMobile ? existing.id : `user_${nextMobile}`;
  const updatedProfile: UserProfile = {
    ...existing,
    id: nextId,
    mobile: nextMobile,
    name: nextName,
    email: nextEmail || undefined,
  };

  if (nextMobile !== oldMobile) {
    const oldDataRaw = localStorage.getItem(`${DATA_KEY_PREFIX}${existing.id}`);
    if (oldDataRaw !== null && !localStorage.getItem(`${DATA_KEY_PREFIX}${nextId}`)) {
      localStorage.setItem(`${DATA_KEY_PREFIX}${nextId}`, oldDataRaw);
    }
    localStorage.removeItem(`${DATA_KEY_PREFIX}${existing.id}`);
    delete accounts[oldMobile];
  }

  accounts[nextMobile] = updatedProfile;
  writeAccounts(accounts);
  saveSession(updatedProfile);
  return { ok: true, profile: updatedProfile };
}

export function changeAccountPin(
  mobile: string,
  currentPin: string,
  newPin: string,
): { ok: true; profile: UserProfile } | { ok: false; error: string } {
  const cleanMobile = mobile.replace(/\D/g, '');
  const cleanCurrent = currentPin.replace(/\D/g, '');
  const cleanNew = newPin.replace(/\D/g, '');

  if (cleanCurrent.length !== 4) {
    return { ok: false, error: 'Please enter your current 4-digit PIN.' };
  }
  if (cleanNew.length !== 4) {
    return { ok: false, error: 'New PIN must be exactly 4 digits.' };
  }

  const accounts = readAccounts();
  const existing = accounts[cleanMobile];
  if (!existing) {
    return { ok: false, error: 'Account record not found.' };
  }
  if (existing.pin && existing.pin !== cleanCurrent) {
    return { ok: false, error: 'Current PIN is incorrect (Galat purana PIN).' };
  }

  const updatedProfile: UserProfile = {
    ...existing,
    pin: cleanNew,
  };
  accounts[cleanMobile] = updatedProfile;
  writeAccounts(accounts);
  saveSession(updatedProfile);
  return { ok: true, profile: updatedProfile };
}

export function verifyMobilePinCredentials(
  mobile: string,
  pin: string,
): { ok: true; isExisting: boolean } | { ok: false; error: string } {
  const cleanMobile = mobile.replace(/\D/g, '');
  const cleanPin = pin.replace(/\D/g, '');

  if (cleanMobile.length !== 10) {
    return {
      ok: false,
      error: 'Kripya 10 ankon ka sahi mobile number dalein (Enter valid 10-digit mobile number).',
    };
  }
  if (cleanPin.length !== 4) {
    return {
      ok: false,
      error: 'Kripya 4 ankon ka PIN dalein (Enter 4-digit PIN).',
    };
  }

  const accounts = readAccounts();
  const existing = accounts[cleanMobile];
  if (existing) {
    if (existing.pin !== cleanPin) {
      return {
        ok: false,
        error: 'Galat PIN hai. Kripya sahi 4-digit PIN dalein (Incorrect PIN).',
      };
    }
    return { ok: true, isExisting: true };
  }

  return { ok: true, isExisting: false };
}

export function loginWithMobilePin(
  mobile: string,
  pin: string,
  displayName?: string,
  email?: string,
): { ok: true; profile: UserProfile; isNewUser: boolean } | { ok: false; error: string } {
  const cleanMobile = mobile.replace(/\D/g, '');
  const cleanPin = pin.replace(/\D/g, '');

  if (cleanMobile.length !== 10) {
    return {
      ok: false,
      error: 'Kripya 10 ankon ka sahi mobile number dalein (Enter valid 10-digit mobile number).',
    };
  }
  if (cleanPin.length !== 4) {
    return {
      ok: false,
      error: 'Kripya 4 ankon ka PIN dalein (Enter 4-digit PIN).',
    };
  }

  const accounts = readAccounts();
  const existing = accounts[cleanMobile];
  const cleanEmail = email?.trim().toLowerCase();

  if (existing) {
    if (existing.pin !== cleanPin) {
      return {
        ok: false,
        error: 'Galat PIN hai. Kripya sahi 4-digit PIN dalein (Incorrect PIN).',
      };
    }
    const updatedProfile: UserProfile = {
      ...existing,
      name: displayName?.trim() || existing.name,
      email: cleanEmail || existing.email,
    };
    accounts[cleanMobile] = updatedProfile;
    writeAccounts(accounts);
    saveSession(updatedProfile);
    return { ok: true, profile: updatedProfile, isNewUser: false };
  }

  const newProfile: UserProfile = {
    id: `user_${cleanMobile}`,
    mobile: cleanMobile,
    name: displayName?.trim() || `User ${cleanMobile.slice(-4)}`,
    email: cleanEmail || undefined,
    isGuest: false,
    pin: cleanPin,
    createdAt: new Date().toISOString(),
  };

  accounts[cleanMobile] = newProfile;
  writeAccounts(accounts);
  saveSession(newProfile);

  // Initialize user data if not present
  if (!localStorage.getItem(`${DATA_KEY_PREFIX}${newProfile.id}`)) {
    saveUserData(newProfile.id, createInitialUserData(false));
  }

  return { ok: true, profile: newProfile, isNewUser: true };
}

export function loadUserData(userId: string): UserData {
  try {
    const raw = localStorage.getItem(`${DATA_KEY_PREFIX}${userId}`);
    if (!raw) {
      const initial = createInitialUserData(false);
      saveUserData(userId, initial);
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<UserData>;
    const loadedBudgets: Record<Category, number> =
      parsed.budgets && typeof parsed.budgets === 'object' && !Array.isArray(parsed.budgets)
        ? ({ ...(parsed.budgets as Record<Category, number>) })
        : { ...INITIAL_ZERO_BUDGETS };
    return {
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      budgets: loadedBudgets,
      recurring: Array.isArray(parsed.recurring)
        ? parsed.recurring
        : DEFAULT_RECURRING.map((r) => ({ ...r })),
    };
  } catch {
    return createInitialUserData(false);
  }
}

export function saveUserData(userId: string, data: UserData): void {
  localStorage.setItem(`${DATA_KEY_PREFIX}${userId}`, JSON.stringify(data));
}
