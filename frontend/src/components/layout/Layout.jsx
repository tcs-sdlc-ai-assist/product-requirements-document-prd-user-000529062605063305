import { useState, useCallback } from 'react';
import PropTypes from 'prop-types';
import Header from './Header';
import Sidebar from './Sidebar';
import Footer from './Footer';

/**
 * App shell layout — Header + Sidebar + main content + Footer.
 * Desktop: sidebar always visible with main content offset (ml-64).
 * Mobile: sidebar hidden by default, toggled via hamburger in the header.
 */
function Layout({ children }) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const handleMenuToggle = useCallback(() => {
    setIsSidebarOpen((prev) => !prev);
  }, []);

  const handleSidebarClose = useCallback(() => {
    setIsSidebarOpen(false);
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header onMenuToggle={handleMenuToggle} />
      <Sidebar isOpen={isSidebarOpen} onClose={handleSidebarClose} />

      <div className="lg:ml-64">
        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          {children}
        </main>
        <Footer />
      </div>
    </div>
  );
}

Layout.propTypes = {
  children: PropTypes.node,
};

export default Layout;
