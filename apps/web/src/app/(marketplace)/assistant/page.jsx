// ui-spec: design-system/dormio/pages/ai-assistant.md
import React from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import AiAssistantWorkspace from '@/components/AiAssistantWorkspace';

export const metadata = {
  title: 'Dormio AI Concierge & Resident Assistant',
  description:
    'Find hostels, PGs, and messes with natural language, or ask your resident stay assistant about rules, dues, menus, and maintenance.',
};

export default function AiAssistantPage() {
  return (
    <div className="min-h-screen flex flex-col bg-canvas text-foreground">
      <Navbar />
      <main className="flex-1">
        <AiAssistantWorkspace defaultMode="SEARCH_CONCIERGE" />
      </main>
      <Footer />
    </div>
  );
}
