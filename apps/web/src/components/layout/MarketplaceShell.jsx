import React from 'react';
import Navbar from '../Navbar';
import Footer from '../Footer';

/**
 * Marketplace App Shell (Public Seeker View)
 * Clean top navigation bar with search pill and category chips + comprehensive footer.
 */
export function MarketplaceShell({ children }) {
  return (
    <div className="min-h-screen flex flex-col bg-canvas text-foreground font-body">
      <Navbar />
      <div className="flex-1">{children}</div>
      <Footer />
    </div>
  );
}

export default MarketplaceShell;
