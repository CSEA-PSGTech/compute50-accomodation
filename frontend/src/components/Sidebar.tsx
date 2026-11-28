import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';
interface SidebarProps {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ isOpen, setIsOpen }) => {
  const location = useLocation();
  const { logout } = useAuth();

  const navigation = [
    { name: 'Dashboard', href: '/home' },
    { name: 'Search Members', href: '/home/accommodation-details' },
    { name: 'All Accommodations', href: '/home/all-accommodations' },
    { name: 'Register User', href: '/home/register-user' },
  ];

  const handleLogout = () => {
    setIsOpen(false);
    logout();
  };

  return (
    <>
      {/* Mobile sidebar overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden"
          onClick={() => setIsOpen(false)}
        >
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm"></div>
        </div>
      )}

      {/* Sidebar - Desktop Only */}
      <div className={`hidden lg:flex flex-col w-64 h-full fixed inset-y-0 left-0 z-50 bg-gradient-to-br from-white via-[rgba(251,191,36,0.14)] to-[#FAF8F4] border-r border-amber-500/20`}>
        <div className="flex flex-col h-full relative">
          {/* Animated background glow */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className="absolute w-48 h-48 -top-24 -left-24 bg-amber-500/10 rounded-full blur-3xl animate-pulse"></div>
            <div className="absolute w-48 h-48 -bottom-24 -right-24 bg-orange-500/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1.5s' }}></div>
          </div>

          {/* Logo/Brand */}
          <div className="relative flex items-center justify-center h-16 px-4 bg-gradient-to-r from-amber-500/30 to-orange-500/30 border-b border-amber-500/20">
            <div className="absolute inset-0 bg-gradient-to-r from-amber-500/10 to-orange-500/10 blur-xl"></div>
            <div className="flex flex-col items-center justify-center relative z-10 select-none">
              <img
                src="/compute%2050_logo.png"
                alt="Compute 50"
                className="h-12 w-auto object-contain"
              />
              <div className="mt-0.5 text-[8px] font-mono font-bold tracking-[0.3em] text-neutral-400 uppercase">
                Accommodation
              </div>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-4 py-6 space-y-2 relative z-10">
            {navigation.map((item) => {
              const isActive = location.pathname === item.href;
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  onClick={() => setIsOpen(false)}
                  className={`group relative flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-all duration-200 ${isActive
                    ? 'bg-gradient-to-r from-amber-500/30 to-orange-500/30 text-amber-600 border-r-4 border-amber-500 shadow-lg shadow-amber-500/20'
                    : 'text-neutral-500 hover:bg-amber-500/10 hover:text-amber-600'
                    }`}
                >
                  {isActive && (
                    <div className="absolute inset-0 bg-gradient-to-r from-amber-500/20 to-orange-500/20 rounded-lg blur-sm"></div>
                  )}
                  <span className="relative z-10">{item.name}</span>
                </Link>
              );
            })}
          </nav>

          {/* Logout */}
          <div className="relative z-10 p-4 border-t border-amber-500/20">
            <button
              onClick={handleLogout}
              className="group relative flex items-center w-full px-4 py-3 text-sm font-medium text-orange-400 rounded-lg hover:bg-orange-500/10 transition-all duration-200 overflow-hidden"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-orange-500/0 to-orange-500/20 opacity-0 group-hover:opacity-100 transition-opacity duration-200"></div>
              <svg className="relative z-10 w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              <span className="relative z-10">Logout</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default Sidebar;