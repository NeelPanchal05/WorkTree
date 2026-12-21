import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  LayoutDashboard,
  FolderKanban,
  CheckSquare,
  ListTodo,
  Users,
  UserCircle,
  LogOut,
  Menu,
  X,
  Sun,
  Moon,
  Layers,
  Search,
} from 'lucide-react';
import { logoutUser } from '../../features/auth/authSlice';
import { notify, toggleTheme } from '../../features/ui/uiSlice';
import { ROLE_BADGE_MAP } from '../../utils/formatters';
import { isManagerOrAdmin } from '../../utils/permissions';
import { Avatar, Badge } from '../common/UI';

export default function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const { theme } = useSelector((state) => state.ui);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/projects', label: 'Projects', icon: FolderKanban },
    { to: '/tasks', label: 'All Tasks', icon: ListTodo },
    { to: '/my-tasks', label: 'My Tasks', icon: CheckSquare },
    ...(isManagerOrAdmin(user)
      ? [{ to: '/team', label: 'Team & Users', icon: Users }]
      : []),
    { to: '/profile', label: 'Profile', icon: UserCircle },
  ];

  const handleLogout = async () => {
    await dispatch(logoutUser());
    dispatch(notify('Logged out successfully', 'info'));
    navigate('/login');
  };

  const handleGlobalSearch = (e) => {
    e.preventDefault();
    const trimmed = globalQuery.trim();
    if (trimmed) {
      navigate(`/tasks?search=${encodeURIComponent(trimmed)}`);
      setGlobalQuery('');
    } else {
      navigate('/tasks');
    }
    setMobileSearchOpen(false);
  };

  const renderNavLinks = (onNavigate) => (
    <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto" aria-label="Main navigation">
      {navItems.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          onClick={onNavigate}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-all duration-150 ${
              isActive
                ? 'bg-slate-900 text-white shadow-sm dark:bg-indigo-600 dark:text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white'
            }`
          }
        >
          <Icon className="h-4 w-4 shrink-0" />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );

  const renderUserFooter = () => (
    <div className="border-t border-slate-200/80 p-3.5 dark:border-white/[0.07] space-y-2.5">
      <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-2.5 ring-1 ring-slate-900/[0.04] dark:bg-white/[0.03] dark:ring-white/[0.06]">
        <Avatar name={user?.name} src={user?.avatar} size="md" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{user?.name}</p>
          <div className="mt-0.5">
            <Badge color={ROLE_BADGE_MAP[user?.role]}>{user?.role}</Badge>
          </div>
        </div>
      </div>
      <button
        type="button"
        onClick={handleLogout}
        className="w-full flex items-center justify-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-medium text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50 hover:text-slate-900 transition dark:bg-white/5 dark:text-slate-300 dark:ring-white/10 dark:hover:bg-white/10"
      >
        <LogOut className="h-3.5 w-3.5" />
        Sign Out
      </button>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#f4f6fa] text-slate-900 dark:bg-[#0b0f19] dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bento-sidebar z-30">
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-200/70 px-5 dark:border-white/[0.07]">
          <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-sm shadow-indigo-600/25">
            <Layers className="h-4 w-4" />
          </div>
          <div>
            <span className="text-base font-bold tracking-tight block leading-none">
              WorkTree
            </span>
            <span className="text-[11px] text-slate-400 font-medium">Workspace</span>
          </div>
        </div>

        {renderNavLinks()}
        {renderUserFooter()}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden animate-fade-in">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bento-sidebar shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-slate-200/70 px-5 dark:border-white/[0.07]">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-white">
                  <Layers className="h-4 w-4" />
                </div>
                <span className="text-base font-bold">WorkTree</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNavLinks(() => setMobileOpen(false))}
            {renderUserFooter()}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex flex-1 flex-col lg:pl-64 min-w-0">
        <header className="sticky top-0 z-20 bento-topbar">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex items-center gap-2.5 flex-1 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="rounded-xl p-2 text-slate-600 hover:bg-white lg:hidden dark:text-slate-300 dark:hover:bg-white/10"
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </button>

              <span className="font-bold text-base tracking-tight lg:hidden truncate">
                WorkTree
              </span>

              {/* Desktop / Tablet Search */}
              <form
                onSubmit={handleGlobalSearch}
                className="relative hidden sm:block flex-1 max-w-md"
              >
                <Search className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={globalQuery}
                  onChange={(e) => setGlobalQuery(e.target.value)}
                  placeholder="Search tasks across projects..."
                  aria-label="Global task search"
                  className="w-full rounded-2xl bg-white pl-10 pr-4 py-2 text-sm text-slate-900 placeholder-slate-400 ring-1 ring-slate-900/[0.06] shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 dark:bg-slate-900/90 dark:text-slate-100 dark:ring-white/10"
                />
              </form>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setMobileSearchOpen((v) => !v)}
                className="rounded-xl bg-white p-2 text-slate-600 ring-1 ring-slate-900/[0.06] shadow-sm sm:hidden dark:bg-slate-900 dark:text-slate-300 dark:ring-white/10"
                aria-label="Toggle search"
              >
                <Search className="h-4 w-4" />
              </button>

              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 hidden md:inline">
                {user?.name}
              </span>

              <button
                type="button"
                onClick={() => dispatch(toggleTheme())}
                className="rounded-xl bg-white p-2 text-slate-600 ring-1 ring-slate-900/[0.06] shadow-sm hover:bg-slate-50 transition dark:bg-slate-900 dark:text-amber-300 dark:ring-white/10 dark:hover:bg-slate-800"
                aria-label="Toggle theme"
                title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              >
                {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {mobileSearchOpen && (
            <form
              onSubmit={handleGlobalSearch}
              className="border-t border-slate-200/70 px-4 py-2.5 sm:hidden dark:border-white/[0.07]"
            >
              <div className="relative">
                <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  autoFocus
                  value={globalQuery}
                  onChange={(e) => setGlobalQuery(e.target.value)}
                  placeholder="Search tasks and press Enter..."
                  className="w-full rounded-xl bg-white pl-9 pr-3 py-2 text-sm ring-1 ring-slate-900/10 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:bg-slate-900 dark:ring-white/10"
                />
              </div>
            </form>
          )}
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}