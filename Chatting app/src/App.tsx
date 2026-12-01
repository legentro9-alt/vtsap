import React, { Suspense, lazy, useState } from 'react';
import {
  CircleDashed,
  MessageSquare,
  Settings,
  AlertTriangle,
  X,
} from 'lucide-react';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ChatProvider, useChat } from './context/ChatContext';
import { ChatList } from './components/chat/ChatList';
import { ChatWindow } from './components/chat/ChatWindow';
import { Avatar, KairoLogo } from './components/icons/KairoIcons';

const AuthScreen = lazy(() =>
  import('./components/auth/AuthScreen').then((m) => ({ default: m.AuthScreen }))
);
const NewChatDrawer = lazy(() =>
  import('./components/chat/NewChatDrawer').then((m) => ({ default: m.NewChatDrawer }))
);
const SettingsDrawer = lazy(() =>
  import('./components/settings/SettingsDrawer').then((m) => ({ default: m.SettingsDrawer }))
);
const StatusDrawer = lazy(() =>
  import('./components/status/StatusDrawer').then((m) => ({ default: m.StatusDrawer }))
);
const ContactInfoDrawer = lazy(() =>
  import('./components/chat/ContactInfoDrawer').then((m) => ({ default: m.ContactInfoDrawer }))
);

const MainShell: React.FC = () => {
  const { userProfile, loading, firestoreError, setFirestoreError } = useAuth();
  const { activeChatId } = useChat();

  const [newChatOpen, setNewChatOpen] = useState(false);
  const [newGroupMode, setNewGroupMode] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);

  if (loading) {
    return (
      <div className="h-screen w-screen bg-[var(--wa-bg-app)] flex flex-col items-center justify-center gap-4">
        <KairoLogo className="w-14 h-14 animate-pulse" />
        <div className="w-40 h-1 bg-[var(--wa-border)] rounded-full overflow-hidden">
          <div className="h-full w-1/2 bg-[#4f46e5] rounded-full animate-[wa-slide-in-right_1s_ease-in-out_infinite]" />
        </div>
        <p className="text-xs text-[var(--wa-text-secondary)]">Connecting to Kairo...</p>
      </div>
    );
  }

  if (!userProfile) {
    return (
      <Suspense fallback={null}>
        <AuthScreen />
      </Suspense>
    );
  }

  const openNewChat = (group = false) => {
    setNewGroupMode(group);
    setSettingsOpen(false);
    setStatusOpen(false);
    setNewChatOpen(true);
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[var(--wa-bg-app)] flex flex-col">
      {/* Optional Firestore warning banner if rules not yet enabled */}
      {firestoreError && (
        <div className="bg-amber-500/15 border-b border-amber-500/30 px-4 py-2 flex items-center justify-between gap-3 text-xs text-amber-800 dark:text-amber-300 shrink-0 z-50">
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span className="truncate">{firestoreError}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setFirestoreError(null)}
              className="p-1 rounded hover:bg-black/10 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 flex min-h-0 w-full max-w-[1440px] mx-auto lg:my-2.5 lg:rounded-xl lg:overflow-hidden lg:shadow-xl lg:border lg:border-[var(--wa-border)] bg-[var(--wa-bg-panel)]">
        {/* Desktop Left Navigation Rail (lg+) */}
        <nav className="hidden lg:flex flex-col items-center justify-between w-[52px] py-2.5 bg-[var(--wa-bg-rail)] border-r border-[var(--wa-border)] shrink-0">
          <div className="flex flex-col items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setSettingsOpen(false);
                setStatusOpen(false);
                setNewChatOpen(false);
              }}
              title="Chats"
              className={`p-2.5 rounded-xl transition-colors cursor-pointer ${
                !settingsOpen && !statusOpen && !newChatOpen
                  ? 'bg-[#4f46e5]/15 text-[#4f46e5]'
                  : 'text-[var(--wa-text-secondary)] hover:bg-black/5 dark:hover:bg-white/10'
              }`}
            >
              <MessageSquare className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setSettingsOpen(false);
                setNewChatOpen(false);
                setStatusOpen(true);
              }}
              title="Status"
              className={`p-2.5 rounded-xl transition-colors cursor-pointer ${
                statusOpen
                  ? 'bg-[#4f46e5]/15 text-[#4f46e5]'
                  : 'text-[var(--wa-text-secondary)] hover:bg-black/5 dark:hover:bg-white/10'
              }`}
            >
              <CircleDashed className="w-5 h-5" />
            </button>
          </div>

          <div className="flex flex-col items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setStatusOpen(false);
                setNewChatOpen(false);
                setSettingsOpen(true);
              }}
              title="Settings"
              className={`p-2.5 rounded-xl transition-colors cursor-pointer ${
                settingsOpen
                  ? 'bg-[#4f46e5]/15 text-[#4f46e5]'
                  : 'text-[var(--wa-text-secondary)] hover:bg-black/5 dark:hover:bg-white/10'
              }`}
            >
              <Settings className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setStatusOpen(false);
                setNewChatOpen(false);
                setSettingsOpen(true);
              }}
              title={userProfile.displayName}
              className="rounded-full hover:opacity-90 transition-opacity cursor-pointer"
            >
              <Avatar
                src={userProfile.photoURL}
                name={userProfile.displayName}
                size="sm"
                colorSeed={userProfile.uid}
              />
            </button>
          </div>
        </nav>

        {/* Left Sidebar: Chat List + Slide-over Drawers */}
        <div
          className={`relative w-full md:w-[290px] lg:w-[310px] xl:w-[330px] h-full shrink-0 transition-transform duration-200 ease-out md:translate-x-0 ${
            activeChatId ? '-translate-x-full md:translate-x-0 hidden md:block' : 'block'
          }`}
        >
          <ChatList
            onOpenNewChat={openNewChat}
            onOpenSettings={() => {
              setStatusOpen(false);
              setNewChatOpen(false);
              setSettingsOpen(true);
            }}
            onOpenStatus={() => {
              setSettingsOpen(false);
              setNewChatOpen(false);
              setStatusOpen(true);
            }}
          />

          <Suspense fallback={null}>
            <NewChatDrawer
              open={newChatOpen}
              initialGroupMode={newGroupMode}
              onClose={() => setNewChatOpen(false)}
            />
            <SettingsDrawer open={settingsOpen} onClose={() => setSettingsOpen(false)} />
            <StatusDrawer open={statusOpen} onClose={() => setStatusOpen(false)} />
          </Suspense>
        </div>

        {/* Center: Active Chat Window */}
        <div
          className={`flex-1 h-full min-w-0 ${
            activeChatId ? 'flex animate-wa-slide-right md:animate-none' : 'hidden md:flex'
          }`}
        >
          <ChatWindow onOpenInfo={() => setInfoOpen((v) => !v)} />
        </div>

        {/* Right: Contact / Group Info Drawer */}
        <Suspense fallback={null}>
          <ContactInfoDrawer open={infoOpen && Boolean(activeChatId)} onClose={() => setInfoOpen(false)} />
        </Suspense>
      </div>
    </div>
  );
};

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ChatProvider>
          <MainShell />
        </ChatProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
