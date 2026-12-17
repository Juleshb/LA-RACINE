export const PERMISSIONS = {
  DASHBOARD: 'dashboard',
  STUDENTS: 'students',
  TEACHERS: 'teachers',
  CLASSES: 'classes',
  COURSES: 'courses',
  MARKS: 'marks',
  ATTENDANCE: 'attendance',
  FEES: 'fees',
  SCHOOL: 'school',
  USERS: 'users',
  CAMPUSES: 'campuses',
  ACADEMIC_YEAR: 'academic_year',
  LIBRARY: 'library',
  E_LIBRARY: 'e_library',
  E_LEARNING: 'e_learning',
  TIMETABLE: 'timetable',
  HOMEWORK: 'homework',
  EXTRACURRICULAR: 'extracurricular',
  TRANSPORT: 'transport',
  COMMUNICATION: 'communication',
  REGISTRATION: 'registration',
  ONLINE_CLASSES: 'online_classes',
  REPORTS: 'reports',
  WEBSITE: 'website',
  AI_TUTOR: 'ai_tutor',
  STAFF_GUIDE: 'staff_guide',
  INVENTORY: 'inventory',
};

export const ROLE_LABELS = {
  SCHOOL_MANAGER: 'School Manager',
  SCHOOL_ADMIN: 'School Admin',
  TEACHER: 'Teacher',
  PARENT: 'Parent',
  STUDENT: 'Student',
  HEAD_OF_STUDIES: 'Head of Studies',
  HEAD_OF_DISCIPLINE: 'Head of Discipline',
  SECRETARY: 'Secretary (Admin)',
  ACCOUNTANT: 'Accountant',
  ACTIVITIES_MANAGER: 'Activities Manager',
  LIBRARIAN: 'Librarian',
  INVENTORY_MANAGER: 'Inventory Manager',
};

/** Roles with full org-wide access (same permissions as School Manager). */
export const MANAGER_ROLES = ['SCHOOL_MANAGER', 'SCHOOL_ADMIN'];

export function isManagerRole(role) {
  return MANAGER_ROLES.includes(role);
}

const CAMPUS_ADMIN = [
  PERMISSIONS.DASHBOARD,
  PERMISSIONS.STUDENTS,
  PERMISSIONS.TEACHERS,
  PERMISSIONS.CLASSES,
  PERMISSIONS.COURSES,
  PERMISSIONS.MARKS,
  PERMISSIONS.ATTENDANCE,
  PERMISSIONS.FEES,
  PERMISSIONS.SCHOOL,
  PERMISSIONS.ACADEMIC_YEAR,
  PERMISSIONS.LIBRARY,
  PERMISSIONS.E_LIBRARY,
  PERMISSIONS.E_LEARNING,
  PERMISSIONS.TIMETABLE,
  PERMISSIONS.HOMEWORK,
  PERMISSIONS.ONLINE_CLASSES,
  PERMISSIONS.EXTRACURRICULAR,
  PERMISSIONS.TRANSPORT,
  PERMISSIONS.COMMUNICATION,
  PERMISSIONS.USERS,
  PERMISSIONS.REPORTS,
  PERMISSIONS.WEBSITE,
  PERMISSIONS.STAFF_GUIDE,
  PERMISSIONS.INVENTORY,
];

export const ROLE_PERMISSIONS = {
  SCHOOL_MANAGER: Object.values(PERMISSIONS),
  SCHOOL_ADMIN: Object.values(PERMISSIONS),
  SECRETARY: CAMPUS_ADMIN,
  HEAD_OF_STUDIES: [
    PERMISSIONS.DASHBOARD,
    PERMISSIONS.STUDENTS,
    PERMISSIONS.TEACHERS,
    PERMISSIONS.CLASSES,
    PERMISSIONS.COURSES,
    PERMISSIONS.MARKS,
    PERMISSIONS.ATTENDANCE,
    PERMISSIONS.SCHOOL,
    PERMISSIONS.TIMETABLE,
    PERMISSIONS.HOMEWORK,
    PERMISSIONS.ONLINE_CLASSES,
    PERMISSIONS.E_LIBRARY,
    PERMISSIONS.E_LEARNING,
    PERMISSIONS.EXTRACURRICULAR,
    PERMISSIONS.TRANSPORT,
    PERMISSIONS.COMMUNICATION,
    PERMISSIONS.REPORTS,
    PERMISSIONS.WEBSITE,
    PERMISSIONS.STAFF_GUIDE,
    PERMISSIONS.INVENTORY,
  ],
  HEAD_OF_DISCIPLINE: [
    PERMISSIONS.DASHBOARD,
    PERMISSIONS.STUDENTS,
    PERMISSIONS.CLASSES,
    PERMISSIONS.ATTENDANCE,
    PERMISSIONS.SCHOOL,
    PERMISSIONS.EXTRACURRICULAR,
    PERMISSIONS.TRANSPORT,
    PERMISSIONS.COMMUNICATION,
    PERMISSIONS.REPORTS,
    PERMISSIONS.WEBSITE,
    PERMISSIONS.STAFF_GUIDE,
  ],
  ACCOUNTANT: [
    PERMISSIONS.DASHBOARD,
    PERMISSIONS.FEES,
    PERMISSIONS.STUDENTS,
    PERMISSIONS.CLASSES,
    PERMISSIONS.ACADEMIC_YEAR,
    PERMISSIONS.SCHOOL,
    PERMISSIONS.TRANSPORT,
    PERMISSIONS.COMMUNICATION,
    PERMISSIONS.REPORTS,
    PERMISSIONS.STAFF_GUIDE,
  ],
  ACTIVITIES_MANAGER: [
    PERMISSIONS.DASHBOARD,
    PERMISSIONS.EXTRACURRICULAR,
    PERMISSIONS.REPORTS,
    PERMISSIONS.STAFF_GUIDE,
  ],
  LIBRARIAN: [
    PERMISSIONS.DASHBOARD,
    PERMISSIONS.LIBRARY,
    PERMISSIONS.E_LIBRARY,
    PERMISSIONS.REPORTS,
    PERMISSIONS.STAFF_GUIDE,
  ],
  INVENTORY_MANAGER: [
    PERMISSIONS.DASHBOARD,
    PERMISSIONS.INVENTORY,
    PERMISSIONS.COMMUNICATION,
    PERMISSIONS.REPORTS,
    PERMISSIONS.STAFF_GUIDE,
  ],
  TEACHER: [
    PERMISSIONS.DASHBOARD,
    PERMISSIONS.STUDENTS,
    PERMISSIONS.CLASSES,
    PERMISSIONS.COURSES,
    PERMISSIONS.MARKS,
    PERMISSIONS.ATTENDANCE,
    PERMISSIONS.TIMETABLE,
    PERMISSIONS.HOMEWORK,
    PERMISSIONS.ONLINE_CLASSES,
    PERMISSIONS.E_LIBRARY,
    PERMISSIONS.E_LEARNING,
    PERMISSIONS.EXTRACURRICULAR,
    PERMISSIONS.TRANSPORT,
    PERMISSIONS.COMMUNICATION,
    PERMISSIONS.STAFF_GUIDE,
    PERMISSIONS.INVENTORY,
  ],
  PARENT: [
    PERMISSIONS.DASHBOARD,
    PERMISSIONS.REGISTRATION,
    PERMISSIONS.ATTENDANCE,
    PERMISSIONS.MARKS,
    PERMISSIONS.FEES,
    PERMISSIONS.TIMETABLE,
    PERMISSIONS.HOMEWORK,
    PERMISSIONS.E_LEARNING,
    PERMISSIONS.ONLINE_CLASSES,
    PERMISSIONS.EXTRACURRICULAR,
    PERMISSIONS.TRANSPORT,
    PERMISSIONS.COMMUNICATION,
  ],
  STUDENT: [
    PERMISSIONS.DASHBOARD,
    PERMISSIONS.HOMEWORK,
    PERMISSIONS.ONLINE_CLASSES,
    PERMISSIONS.E_LIBRARY,
    PERMISSIONS.E_LEARNING,
    PERMISSIONS.AI_TUTOR,
  ],
};

const STOCK_DESK = ['SCHOOL_MANAGER', 'SCHOOL_ADMIN', 'INVENTORY_MANAGER'];
const STOCK_VIEW = [...STOCK_DESK, 'HEAD_OF_STUDIES', 'SECRETARY'];
const STOCK_REQUEST = [...STOCK_VIEW, 'TEACHER'];

function stockNav(to, icon, label, navSlug, roles) {
  return { to, permission: PERMISSIONS.INVENTORY, icon, label, navSlug, roles };
}

export const STOCK_NAV_ITEMS = [
  stockNav('inventory/overview', 'LayoutDashboard', 'Overview', 'stock-overview', STOCK_VIEW),
  stockNav('inventory/articles', 'Package', 'Articles', 'stock-articles', STOCK_DESK),
  stockNav('inventory/categories', 'BookOpen', 'Categories', 'stock-categories', STOCK_DESK),
  stockNav('inventory/stores', 'School', 'Stores', 'stock-stores', STOCK_DESK),
  stockNav('inventory/suppliers', 'Users', 'Suppliers', 'stock-suppliers', STOCK_DESK),
  stockNav('inventory/purchases', 'Wallet', 'Purchases', 'stock-purchases', STOCK_DESK),
  stockNav('inventory/entries', 'ClipboardCheck', 'Stock in', 'stock-entries', STOCK_DESK),
  stockNav('inventory/exits', 'ClipboardList', 'Stock out', 'stock-exits', STOCK_DESK),
  stockNav('inventory/requests', 'FileText', 'Requests', 'stock-requests', STOCK_REQUEST),
  stockNav('inventory/transfers', 'Bus', 'Transfers', 'stock-transfers', STOCK_DESK),
  stockNav('inventory/count', 'Award', 'Stock count', 'stock-count', STOCK_DESK),
  stockNav('inventory/assets', 'CreditCard', 'Equipment', 'stock-assets', STOCK_DESK),
  stockNav('inventory/reports', 'BarChart3', 'Stock reports', 'stock-reports', STOCK_DESK),
  stockNav('inventory/history', 'FileText', 'History', 'stock-history', STOCK_DESK),
  stockNav('inventory/settings', 'Shield', 'Rules', 'stock-rules', STOCK_DESK),
];

export const NAV_ITEMS = [
  { to: '', permission: PERMISSIONS.DASHBOARD, icon: 'LayoutDashboard', label: 'Dashboard' },
  { to: 'updates', permission: PERMISSIONS.DASHBOARD, icon: 'Megaphone', label: 'Latest updates' },
  { to: 'ask-ai', permission: PERMISSIONS.STAFF_GUIDE, icon: 'Bot', label: 'Ask La Racine AI' },
  { to: 'reports', permission: PERMISSIONS.REPORTS, icon: 'BarChart3', label: 'Reports' },
  { to: 'communication', permission: PERMISSIONS.COMMUNICATION, icon: 'MessageSquare', label: 'Communication' },
  { to: 'students', permission: PERMISSIONS.STUDENTS, icon: 'Users', label: 'Students' },
  { to: 'teachers', permission: PERMISSIONS.TEACHERS, icon: 'GraduationCap', label: 'Teachers' },
  { to: 'id-cards', permission: PERMISSIONS.STUDENTS, icon: 'CreditCard', label: 'ID Cards' },
  { to: 'classes', permission: PERMISSIONS.CLASSES, icon: 'BookOpen', label: 'Classes' },
  { to: 'courses', permission: PERMISSIONS.COURSES, icon: 'BookMarked', label: 'Courses' },
  { to: 'marks', permission: PERMISSIONS.MARKS, icon: 'Award', label: 'Marks' },
  { to: 'midterms', permission: PERMISSIONS.MARKS, icon: 'Calendar', label: 'Périodes' },
  { to: 'bulletin-report', permission: PERMISSIONS.MARKS, icon: 'FileText', label: 'Bulletin' },
  { to: 'attendance', permission: PERMISSIONS.ATTENDANCE, icon: 'ClipboardCheck', label: 'Attendance' },
  { to: 'presence-report', permission: PERMISSIONS.ATTENDANCE, icon: 'CalendarRange', label: 'Presence report' },
  { to: 'fees', permission: PERMISSIONS.FEES, icon: 'Wallet', label: 'Fees' },
  { to: 'finance', permission: PERMISSIONS.FEES, icon: 'BarChart3', label: 'Finance desk' },
  { to: 'tuition-ledger', permission: PERMISSIONS.FEES, icon: 'ClipboardList', label: 'Tuition ledger' },
  { to: 'fee-expenses', permission: PERMISSIONS.FEES, icon: 'Scale', label: 'Fees & expenses', navSlug: 'fee-expenses' },
  { to: 'library', permission: PERMISSIONS.LIBRARY, icon: 'Library', label: 'Library' },
  { to: 'e-library', permission: PERMISSIONS.E_LIBRARY, icon: 'Library', label: 'E-Library' },
  { to: 'e-learning', permission: PERMISSIONS.E_LEARNING, icon: 'GraduationCap', label: 'E-Learning' },
  { to: 'science-quiz', permission: PERMISSIONS.E_LEARNING, icon: 'FlaskConical', label: 'Online quiz' },
  { to: 'timetable', permission: PERMISSIONS.TIMETABLE, icon: 'Clock', label: 'Timetable' },
  { to: 'homework', permission: PERMISSIONS.HOMEWORK, icon: 'FileText', label: 'Homework' },
  { to: 'online-classes', permission: PERMISSIONS.ONLINE_CLASSES, icon: 'Video', label: 'Online classes' },
  { to: 'extracurricular', permission: PERMISSIONS.EXTRACURRICULAR, icon: 'Sparkles', label: 'Activities' },
  { to: 'transport', permission: PERMISSIONS.TRANSPORT, icon: 'Bus', label: 'Transport' },
  { to: 'school', permission: PERMISSIONS.SCHOOL, icon: 'School', label: 'School Profile' },
  { to: 'website', permission: PERMISSIONS.WEBSITE, icon: 'Globe', label: 'Website CMS' },
  { to: 'academic-years', permission: PERMISSIONS.ACADEMIC_YEAR, icon: 'Calendar', label: 'Academic Year' },
  { to: 'users', permission: PERMISSIONS.USERS, icon: 'Shield', label: 'Users' },
  { to: 'access', permission: PERMISSIONS.CAMPUSES, icon: 'Shield', label: 'Access' },
  ...STOCK_NAV_ITEMS,
];

/** Parent-facing menu — labels and routes tuned for families */
export const PARENT_NAV_ITEMS = [
  { to: '', permission: PERMISSIONS.DASHBOARD, icon: 'LayoutDashboard', label: 'Home' },
  { to: 'updates', permission: PERMISSIONS.DASHBOARD, icon: 'Megaphone', label: 'Latest updates' },
  { to: 'register-child', permission: PERMISSIONS.REGISTRATION, icon: 'FileText', label: 'Register child' },
  { to: 'child-accounts', permission: PERMISSIONS.REGISTRATION, icon: 'Shield', label: 'Child accounts' },
  { to: 'my-registrations', permission: PERMISSIONS.REGISTRATION, icon: 'ClipboardList', label: 'My applications' },
  { to: 'communication', permission: PERMISSIONS.COMMUNICATION, icon: 'MessageSquare', label: 'Messages' },
  { to: 'attendance', permission: PERMISSIONS.ATTENDANCE, icon: 'ClipboardCheck', label: 'Attendance' },
  { to: 'bulletin-report', permission: PERMISSIONS.MARKS, icon: 'Award', label: 'Report cards' },
  { to: 'midterms', permission: PERMISSIONS.MARKS, icon: 'Calendar', label: 'Périodes' },
  { to: 'homework', permission: PERMISSIONS.HOMEWORK, icon: 'BookOpen', label: 'Homework' },
  { to: 'e-learning', permission: PERMISSIONS.E_LEARNING, icon: 'GraduationCap', label: 'E-Learning' },
  { to: 'online-classes', permission: PERMISSIONS.ONLINE_CLASSES, icon: 'Video', label: 'Live classes' },
  { to: 'timetable', permission: PERMISSIONS.TIMETABLE, icon: 'Clock', label: 'Timetable' },
  { to: 'fees', permission: PERMISSIONS.FEES, icon: 'Wallet', label: 'Fees & payments' },
  { to: 'transport', permission: PERMISSIONS.TRANSPORT, icon: 'Bus', label: 'School bus' },
  { to: 'extracurricular', permission: PERMISSIONS.EXTRACURRICULAR, icon: 'Sparkles', label: 'Activities' },
];

export const PARENT_NAV_GROUPS = [
  { id: 'overview', title: 'Overview', permissions: [PERMISSIONS.DASHBOARD, PERMISSIONS.REGISTRATION] },
  { id: 'messages', title: 'Messages', permissions: [PERMISSIONS.COMMUNICATION] },
  { id: 'children', title: 'My children', permissions: [PERMISSIONS.ATTENDANCE, PERMISSIONS.MARKS, PERMISSIONS.HOMEWORK, PERMISSIONS.E_LEARNING, PERMISSIONS.TIMETABLE, PERMISSIONS.ONLINE_CLASSES] },
  { id: 'services', title: 'School services', permissions: [PERMISSIONS.FEES, PERMISSIONS.TRANSPORT, PERMISSIONS.EXTRACURRICULAR] },
];

/** Teacher-facing menu — daily classroom tools */
export const TEACHER_NAV_ITEMS = [
  { to: '', permission: PERMISSIONS.DASHBOARD, icon: 'LayoutDashboard', label: 'Home' },
  { to: 'updates', permission: PERMISSIONS.DASHBOARD, icon: 'Megaphone', label: 'Latest updates' },
  { to: 'ask-ai', permission: PERMISSIONS.STAFF_GUIDE, icon: 'Bot', label: 'Ask La Racine AI' },
  { to: 'communication', permission: PERMISSIONS.COMMUNICATION, icon: 'MessageSquare', label: 'Messages' },
  { to: 'classes', permission: PERMISSIONS.CLASSES, icon: 'BookOpen', label: 'My classes' },
  { to: 'students', permission: PERMISSIONS.STUDENTS, icon: 'Users', label: 'My students' },
  { to: 'courses', permission: PERMISSIONS.COURSES, icon: 'BookMarked', label: 'My courses' },
  { to: 'attendance', permission: PERMISSIONS.ATTENDANCE, icon: 'ClipboardCheck', label: 'Attendance' },
  { to: 'presence-report', permission: PERMISSIONS.ATTENDANCE, icon: 'CalendarRange', label: 'Presence report' },
  { to: 'marks', permission: PERMISSIONS.MARKS, icon: 'Award', label: 'Enter marks' },
  { to: 'homework', permission: PERMISSIONS.HOMEWORK, icon: 'FileText', label: 'Homework' },
  { to: 'online-classes', permission: PERMISSIONS.ONLINE_CLASSES, icon: 'Video', label: 'Live classes' },
  { to: 'timetable', permission: PERMISSIONS.TIMETABLE, icon: 'Clock', label: 'My timetable' },
  { to: 'extracurricular', permission: PERMISSIONS.EXTRACURRICULAR, icon: 'Sparkles', label: 'Activities' },
  { to: 'transport', permission: PERMISSIONS.TRANSPORT, icon: 'Bus', label: 'Transport' },
  { to: 'inventory/requests', permission: PERMISSIONS.INVENTORY, icon: 'Package', label: 'Material requests', navSlug: 'stock-requests' },
];

export const TEACHER_NAV_GROUPS = [
  { id: 'overview', title: 'Overview', permissions: [PERMISSIONS.DASHBOARD, PERMISSIONS.STAFF_GUIDE] },
  { id: 'messages', title: 'Messages', permissions: [PERMISSIONS.COMMUNICATION] },
  { id: 'classroom', title: 'My classroom', permissions: [PERMISSIONS.CLASSES, PERMISSIONS.STUDENTS, PERMISSIONS.COURSES, PERMISSIONS.ATTENDANCE] },
  { id: 'teaching', title: 'Teaching', permissions: [PERMISSIONS.MARKS, PERMISSIONS.HOMEWORK, PERMISSIONS.ONLINE_CLASSES, PERMISSIONS.TIMETABLE] },
  { id: 'school', title: 'School', permissions: [PERMISSIONS.EXTRACURRICULAR, PERMISSIONS.TRANSPORT, PERMISSIONS.INVENTORY] },
];

/** Student-facing menu — learning resources only */
export const STUDENT_NAV_ITEMS = [
  { to: '', permission: PERMISSIONS.DASHBOARD, icon: 'LayoutDashboard', label: 'Home', shortLabel: 'Home' },
  { to: 'updates', permission: PERMISSIONS.DASHBOARD, icon: 'Megaphone', label: 'Latest updates', shortLabel: 'Updates' },
  { to: 'homework', permission: PERMISSIONS.HOMEWORK, icon: 'BookOpen', label: 'My homework', shortLabel: 'Homework' },
  { to: 'ai-tutor', permission: PERMISSIONS.AI_TUTOR, icon: 'Bot', label: 'Ask AI', shortLabel: 'AI' },
  { to: 'online-classes', permission: PERMISSIONS.ONLINE_CLASSES, icon: 'Video', label: 'Live classes', shortLabel: 'Live' },
  { to: 'e-library', permission: PERMISSIONS.E_LIBRARY, icon: 'Library', label: 'E-Library', shortLabel: 'E-Library' },
  { to: 'e-learning', permission: PERMISSIONS.E_LEARNING, icon: 'GraduationCap', label: 'E-Learning', shortLabel: 'Learning' },
  { to: 'science-quiz', permission: PERMISSIONS.E_LEARNING, icon: 'FlaskConical', label: 'Online quiz', shortLabel: 'Quiz' },
];

export const STUDENT_NAV_GROUPS = [
  { id: 'learning', title: 'My learning', permissions: [PERMISSIONS.DASHBOARD, PERMISSIONS.HOMEWORK, PERMISSIONS.AI_TUTOR, PERMISSIONS.ONLINE_CLASSES, PERMISSIONS.E_LIBRARY, PERMISSIONS.E_LEARNING] },
];

/** Accountant-facing menu — finance, students, and school services */
export const ACCOUNTANT_NAV_ITEMS = [
  { to: '', permission: PERMISSIONS.DASHBOARD, icon: 'LayoutDashboard', label: 'Home' },
  { to: 'updates', permission: PERMISSIONS.DASHBOARD, icon: 'Megaphone', label: 'Latest updates' },
  { to: 'ask-ai', permission: PERMISSIONS.STAFF_GUIDE, icon: 'Bot', label: 'Ask La Racine AI' },
  { to: 'reports', permission: PERMISSIONS.REPORTS, icon: 'BarChart3', label: 'Reports' },
  { to: 'communication', permission: PERMISSIONS.COMMUNICATION, icon: 'MessageSquare', label: 'Messages' },
  { to: 'students', permission: PERMISSIONS.STUDENTS, icon: 'Users', label: 'Students' },
  { to: 'students/register', permission: PERMISSIONS.STUDENTS, icon: 'FileText', label: 'Register student', navSlug: 'register-student' },
  { to: 'id-cards', permission: PERMISSIONS.STUDENTS, icon: 'CreditCard', label: 'ID Cards' },
  { to: 'classes', permission: PERMISSIONS.CLASSES, icon: 'BookOpen', label: 'Classes' },
  { to: 'fees', permission: PERMISSIONS.FEES, icon: 'Wallet', label: 'Fees & payments' },
  { to: 'finance', permission: PERMISSIONS.FEES, icon: 'BarChart3', label: 'Finance desk' },
  { to: 'tuition-ledger', permission: PERMISSIONS.FEES, icon: 'ClipboardList', label: 'Tuition ledger' },
  { to: 'fee-expenses', permission: PERMISSIONS.FEES, icon: 'Scale', label: 'Fees & expenses', navSlug: 'fee-expenses' },
  { to: 'transport', permission: PERMISSIONS.TRANSPORT, icon: 'Bus', label: 'Transport' },
  { to: 'academic-years', permission: PERMISSIONS.ACADEMIC_YEAR, icon: 'Calendar', label: 'Academic year' },
  { to: 'school', permission: PERMISSIONS.SCHOOL, icon: 'School', label: 'School profile' },
];

export const ACCOUNTANT_NAV_GROUPS = [
  { id: 'overview', title: 'Overview', permissions: [PERMISSIONS.DASHBOARD, PERMISSIONS.REPORTS, PERMISSIONS.COMMUNICATION, PERMISSIONS.STAFF_GUIDE] },
  { id: 'students', title: 'Students', permissions: [PERMISSIONS.STUDENTS, PERMISSIONS.CLASSES] },
  { id: 'finance', title: 'Finance', permissions: [PERMISSIONS.FEES] },
  { id: 'services', title: 'Services', permissions: [PERMISSIONS.TRANSPORT] },
  { id: 'administration', title: 'Administration', permissions: [PERMISSIONS.ACADEMIC_YEAR, PERMISSIONS.SCHOOL] },
];

/** Activities Manager — activities only (list, add, enroll, assign coach, reports) */
export const ACTIVITIES_MANAGER_NAV_ITEMS = [
  { to: '', permission: PERMISSIONS.DASHBOARD, icon: 'LayoutDashboard', label: 'Home' },
  { to: 'updates', permission: PERMISSIONS.DASHBOARD, icon: 'Megaphone', label: 'Latest updates' },
  { to: 'ask-ai', permission: PERMISSIONS.STAFF_GUIDE, icon: 'Bot', label: 'Ask La Racine AI' },
  { to: 'extracurricular', permission: PERMISSIONS.EXTRACURRICULAR, icon: 'Sparkles', label: 'Activities' },
  { to: 'reports', permission: PERMISSIONS.REPORTS, icon: 'BarChart3', label: 'Activity reports' },
];

export const ACTIVITIES_MANAGER_NAV_GROUPS = [
  { id: 'overview', title: 'Overview', permissions: [PERMISSIONS.DASHBOARD, PERMISSIONS.STAFF_GUIDE] },
  { id: 'activities', title: 'Activities', permissions: [PERMISSIONS.EXTRACURRICULAR, PERMISSIONS.REPORTS] },
];

export const INVENTORY_MANAGER_NAV_ITEMS = [
  { to: 'updates', permission: PERMISSIONS.DASHBOARD, icon: 'Megaphone', label: 'Latest updates' },
  { to: 'ask-ai', permission: PERMISSIONS.STAFF_GUIDE, icon: 'Bot', label: 'Ask La Racine AI' },
  { to: 'communication', permission: PERMISSIONS.COMMUNICATION, icon: 'MessageSquare', label: 'Messages' },
  ...STOCK_NAV_ITEMS,
];

export const INVENTORY_MANAGER_NAV_GROUPS = [
  { id: 'overview', title: 'Overview', permissions: [PERMISSIONS.DASHBOARD, PERMISSIONS.STAFF_GUIDE, PERMISSIONS.COMMUNICATION] },
  { id: 'stock', title: 'Stock & inventory', permissions: [PERMISSIONS.INVENTORY] },
];

const STAFF_ROLES = new Set([
  'SCHOOL_MANAGER',
  'SCHOOL_ADMIN',
  'SECRETARY',
  'HEAD_OF_STUDIES',
  'HEAD_OF_DISCIPLINE',
  'ACCOUNTANT',
  'ACTIVITIES_MANAGER',
  'LIBRARIAN',
]);

/** Staff / admin sidebar groups — collapsible sections */
export const ADMIN_NAV_GROUPS = [
  { id: 'overview', title: 'Overview', permissions: [PERMISSIONS.DASHBOARD, PERMISSIONS.REPORTS, PERMISSIONS.COMMUNICATION, PERMISSIONS.STAFF_GUIDE] },
  { id: 'people', title: 'People', permissions: [PERMISSIONS.STUDENTS, PERMISSIONS.TEACHERS, PERMISSIONS.USERS] },
  { id: 'classes', title: 'Classes & courses', permissions: [PERMISSIONS.CLASSES, PERMISSIONS.COURSES, PERMISSIONS.TIMETABLE] },
  { id: 'assessment', title: 'Assessment', permissions: [PERMISSIONS.MARKS, PERMISSIONS.ATTENDANCE, PERMISSIONS.HOMEWORK] },
  { id: 'digital', title: 'Digital learning', permissions: [PERMISSIONS.ONLINE_CLASSES, PERMISSIONS.E_LIBRARY, PERMISSIONS.E_LEARNING] },
  { id: 'library', title: 'Library', permissions: [PERMISSIONS.LIBRARY] },
  { id: 'activities', title: 'Activities & transport', permissions: [PERMISSIONS.EXTRACURRICULAR, PERMISSIONS.TRANSPORT] },
  { id: 'finance', title: 'Finance', permissions: [PERMISSIONS.FEES] },
  { id: 'stock', title: 'Stock & inventory', permissions: [PERMISSIONS.INVENTORY] },
  { id: 'administration', title: 'Administration', permissions: [PERMISSIONS.ACADEMIC_YEAR, PERMISSIONS.SCHOOL, PERMISSIONS.WEBSITE, PERMISSIONS.CAMPUSES] },
];

/** @deprecated use ADMIN_NAV_GROUPS */
export const MANAGER_NAV_GROUPS = ADMIN_NAV_GROUPS;

export function hasPermission(role, permission, grants) {
  if (Array.isArray(grants)) return grants.includes(permission);
  return (ROLE_PERMISSIONS[role] || []).includes(permission);
}

function buildNavPath(campusId, to) {
  return campusId ? `/campus/${campusId}${to ? `/${to}` : ''}` : to;
}

function showNavItem(item, role, grants) {
  if (item.roles && !item.roles.includes(role)) return false;
  return hasPermission(role, item.permission, grants);
}

export function getNavForRole(role, campusId, grants) {
  const source = role === 'PARENT'
    ? PARENT_NAV_ITEMS
    : role === 'TEACHER'
      ? TEACHER_NAV_ITEMS
      : role === 'STUDENT'
        ? STUDENT_NAV_ITEMS
        : role === 'ACCOUNTANT'
          ? ACCOUNTANT_NAV_ITEMS
          : role === 'ACTIVITIES_MANAGER'
            ? ACTIVITIES_MANAGER_NAV_ITEMS
            : role === 'INVENTORY_MANAGER'
              ? INVENTORY_MANAGER_NAV_ITEMS
              : NAV_ITEMS;
  const base = source.filter((item) => showNavItem(item, role, grants));
  return base.map((item) => ({
    ...item,
    to: buildNavPath(campusId, item.to),
  }));
}

export function getNavGroupsForRole(role, campusId, grants) {
  if (role === 'ACCOUNTANT') {
    const items = ACCOUNTANT_NAV_ITEMS
      .filter((item) => showNavItem(item, role, grants))
      .map((item) => ({
        ...item,
        to: buildNavPath(campusId, item.to),
      }));

    return ACCOUNTANT_NAV_GROUPS.map((group) => ({
      id: group.id,
      title: group.title,
      items: items.filter((item) => group.permissions.includes(item.permission)),
    })).filter((group) => group.items.length > 0);
  }

  if (role === 'ACTIVITIES_MANAGER') {
    const items = ACTIVITIES_MANAGER_NAV_ITEMS
      .filter((item) => showNavItem(item, role, grants))
      .map((item) => ({
        ...item,
        to: buildNavPath(campusId, item.to),
      }));

    return ACTIVITIES_MANAGER_NAV_GROUPS.map((group) => ({
      id: group.id,
      title: group.title,
      items: items.filter((item) => group.permissions.includes(item.permission)),
    })).filter((group) => group.items.length > 0);
  }

  if (role === 'INVENTORY_MANAGER') {
    const items = INVENTORY_MANAGER_NAV_ITEMS
      .filter((item) => showNavItem(item, role, grants))
      .map((item) => ({
        ...item,
        to: buildNavPath(campusId, item.to),
      }));

    return INVENTORY_MANAGER_NAV_GROUPS.map((group) => ({
      id: group.id,
      title: group.title,
      items: items.filter((item) => group.permissions.includes(item.permission)),
    })).filter((group) => group.items.length > 0);
  }

  if (STAFF_ROLES.has(role)) {
    const items = NAV_ITEMS
      .filter((item) => showNavItem(item, role, grants))
      .map((item) => ({
        ...item,
        to: buildNavPath(campusId, item.to),
      }));

    return ADMIN_NAV_GROUPS.map((group) => ({
      id: group.id,
      title: group.title,
      items: items.filter((item) => group.permissions.includes(item.permission)),
    })).filter((group) => group.items.length > 0);
  }

  if (role === 'PARENT') {
    const items = PARENT_NAV_ITEMS
      .filter((item) => showNavItem(item, role, grants))
      .map((item) => ({
        ...item,
        to: buildNavPath(campusId, item.to),
      }));

    return PARENT_NAV_GROUPS.map((group) => ({
      id: group.id,
      title: group.title,
      items: items.filter((item) => group.permissions.includes(item.permission)),
    })).filter((group) => group.items.length > 0);
  }

  if (role === 'TEACHER') {
    const items = TEACHER_NAV_ITEMS
      .filter((item) => showNavItem(item, role, grants))
      .map((item) => ({
        ...item,
        to: buildNavPath(campusId, item.to),
      }));

    return TEACHER_NAV_GROUPS.map((group) => ({
      id: group.id,
      title: group.title,
      items: items.filter((item) => group.permissions.includes(item.permission)),
    })).filter((group) => group.items.length > 0);
  }

  if (role === 'STUDENT') {
    const items = STUDENT_NAV_ITEMS
      .filter((item) => showNavItem(item, role, grants))
      .map((item) => ({
        ...item,
        to: buildNavPath(campusId, item.to),
      }));

    return STUDENT_NAV_GROUPS.map((group) => ({
      id: group.id,
      title: group.title,
      items: items.filter((item) => group.permissions.includes(item.permission)),
    })).filter((group) => group.items.length > 0);
  }

  return null;
}

export function getLoginRedirect(user, defaultCampusId) {
  if (isManagerRole(user.role)) return '/campuses';
  if (user.role === 'INVENTORY_MANAGER' && defaultCampusId) return `/campus/${defaultCampusId}/inventory/overview`;
  if (defaultCampusId) return `/campus/${defaultCampusId}`;
  return '/campuses';
}
