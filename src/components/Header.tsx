import React, { useState } from 'react';
import { LogOut, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';

export type ActiveTab = 'storefront' | 'bookings' | 'fleet';

interface HeaderProps {
  activeTab: ActiveTab;
  onNavigate: (tab: ActiveTab, sectionId?: string) => void;
}

export const Header: React.FC<HeaderProps> = ({ activeTab, onNavigate }) => {
  const { dbUser, firebaseUser, loading, signInWithGoogle, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const firstName =
    dbUser?.name?.split(' ')[0] ||
    firebaseUser?.displayName?.split(' ')[0] ||
    'Akun';

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('storefront')}
          className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 rounded"
        >
          VeloDrive - Alam Rentcar
        </button>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav
          aria-label="Navigasi Utama"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
        >
          <button
            type="button"
            onClick={() => onNavigate('storefront', 'katalog-armada')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'storefront'
                ? 'border-blue-700 text-slate-900 font-semibold'
                : 'border-transparent hover:text-slate-900'
            }`}
          >
            Armada
          </button>
          <button
            type="button"
            onClick={() => onNavigate('storefront', 'cara-sewa')}
            className="whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:text-slate-900 transition-colors cursor-pointer"
          >
            Cara Sewa
          </button>
          <button
            type="button"
            onClick={() => onNavigate('bookings')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'bookings'
                ? 'border-blue-700 text-slate-900 font-semibold'
                : 'border-transparent hover:text-slate-900'
            }`}
          >
            Pesanan Saya
          </button>
          <button
            type="button"
            onClick={() => onNavigate('fleet')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'fleet'
                ? 'border-blue-700 text-slate-900 font-semibold'
                : 'border-transparent hover:text-slate-900'
            }`}
          >
            Manajemen Armada
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="relative flex items-center shrink-0">
          {loading ? (
            <div className="h-10 w-28 bg-slate-100 rounded-lg animate-pulse" />
          ) : firebaseUser ? (
            <div>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
              >
                <User className="w-4 h-4 text-slate-600" />
                <span className="max-w-[120px] truncate">{firstName}</span>
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-60 bg-white border border-slate-200 rounded-xl shadow-lg p-3 z-50">
                  <div className="pb-2.5 mb-2.5 border-b border-slate-100">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {dbUser?.name || firebaseUser.displayName}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {dbUser?.email || firebaseUser.email}
                    </p>
                    <p className="text-xs text-blue-700 font-medium mt-1">
                      {dbUser?.role === 'admin' ? 'Admin Armada' : 'Pelanggan'}
                    </p>
                  </div>
                  <div className="md:hidden flex flex-col gap-1 pb-2 mb-2 border-b border-slate-100">
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onNavigate('storefront');
                      }}
                      className="text-left px-2.5 py-2 text-sm text-slate-700 hover:bg-slate-50 rounded-lg"
                    >
                      Armada
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onNavigate('bookings');
                      }}
                      className="text-left px-2.5 py-2 text-sm text-slate-700 hover:bg-slate-50 rounded-lg"
                    >
                      Pesanan Saya
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onNavigate('fleet');
                      }}
                      className="text-left px-2.5 py-2 text-sm text-slate-700 hover:bg-slate-50 rounded-lg"
                    >
                      Manajemen Armada
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      setMenuOpen(false);
                      await logout();
                    }}
                    className="w-full inline-flex items-center gap-2 px-2.5 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Keluar Akun</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={signInWithGoogle}
              className="px-4 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
            >
              Masuk Google
            </button>
          )}
        </div>
      </div>

      {/* Compact mobile nav bar */}
      <div className="md:hidden border-t border-slate-100 px-4 py-2 flex items-center justify-between gap-2 overflow-x-auto">
        <button
          type="button"
          onClick={() => onNavigate('storefront')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
            activeTab === 'storefront'
              ? 'bg-slate-900 text-white'
              : 'text-slate-600'
          }`}
        >
          Armada
        </button>
        <button
          type="button"
          onClick={() => onNavigate('bookings')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
            activeTab === 'bookings'
              ? 'bg-slate-900 text-white'
              : 'text-slate-600'
          }`}
        >
          Pesanan Saya
        </button>
        <button
          type="button"
          onClick={() => onNavigate('fleet')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
            activeTab === 'fleet'
              ? 'bg-slate-900 text-white'
              : 'text-slate-600'
          }`}
        >
          Kelola Armada
        </button>
      </div>
    </header>
  );
};
