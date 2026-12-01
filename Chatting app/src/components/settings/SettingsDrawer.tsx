import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Camera,
  Check,
  Edit2,
  HelpCircle,
  KeyRound,
  Lock,
  LogOut,
  MessageSquare,
  Moon,
  Palette,
  Sun,
  Monitor,
  Volume2,
  RotateCcw,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme, WALLPAPER_OPTIONS } from '../../context/ThemeContext';
import { Avatar } from '../icons/KairoIcons';
import { compressImageToBase64 } from '../../utils/formatters';
import type { FontSizeOption, ThemeMode } from '../../types/chat';

interface SettingsDrawerProps {
  open: boolean;
  onClose: () => void;
}

type SettingsPage = 'main' | 'profile' | 'account' | 'privacy' | 'chats' | 'notifications' | 'help';

const ABOUT_PRESETS = [
  'Hey there! I am using Kairo.',
  'Available',
  'Busy',
  'At work',
  'In a meeting',
  'Battery about to die',
  'Sleeping 😴',
];

export const SettingsDrawer: React.FC<SettingsDrawerProps> = ({ open, onClose }) => {
  const { userProfile, updateUserProfile, resetPassword, logout } = useAuth();
  const { settings, updateSettings, resetSettings } = useTheme();

  const [page, setPage] = useState<SettingsPage>('main');
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(userProfile?.displayName || '');
  const [editingAbout, setEditingAbout] = useState(false);
  const [aboutInput, setAboutInput] = useState(userProfile?.about || '');
  const [resetSent, setResetSent] = useState(false);

  const fileRef = useRef<HTMLInputElement>(null);

  if (!open || !userProfile) return null;

  const handleBack = () => {
    if (page === 'main') {
      onClose();
    } else {
      setPage('main');
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToBase64(file, 320, 0.78);
      await updateUserProfile({ photoURL: compressed });
    } catch {
      // ignore
    }
  };

  const saveName = async () => {
    if (nameInput.trim()) {
      await updateUserProfile({ displayName: nameInput.trim() });
    }
    setEditingName(false);
  };

  const saveAbout = async (val?: string) => {
    const next = (val ?? aboutInput).trim();
    if (next) {
      await updateUserProfile({ about: next });
      setAboutInput(next);
    }
    setEditingAbout(false);
  };

  const pageTitle: Record<SettingsPage, string> = {
    main: 'Settings',
    profile: 'Profile',
    account: 'Account',
    privacy: 'Privacy',
    chats: 'Chats',
    notifications: 'Notifications',
    help: 'Help',
  };

  const Toggle: React.FC<{ checked: boolean; onChange: (val: boolean) => void }> = ({
    checked,
    onChange,
  }) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer shrink-0 ${
        checked ? 'bg-[#4f46e5]' : 'bg-[var(--wa-border-strong)]'
      }`}
    >
      <span
        className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );

  return (
    <div className="absolute inset-0 z-30 bg-[var(--wa-bg-panel)] flex flex-col animate-wa-slide-left">
      {/* Header */}
      <header className="h-[88px] bg-[#3730a3] dark:bg-[var(--wa-bg-panel-header)] text-white px-4 pb-3.5 flex items-end gap-4 shrink-0">
        <button
          type="button"
          onClick={handleBack}
          className="p-1.5 -ml-1.5 rounded-full hover:bg-white/10 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h2 className="text-lg font-semibold">{pageTitle[page]}</h2>
      </header>

      {/* Body */}
      <div className="flex-1 overflow-y-auto wa-scrollbar">
        {page === 'main' && (
          <div className="py-2">
            {/* Profile Summary Row */}
            <button
              type="button"
              onClick={() => {
                setNameInput(userProfile.displayName);
                setAboutInput(userProfile.about);
                setPage('profile');
              }}
              className="w-full px-5 py-4 flex items-center gap-4 hover:bg-[var(--wa-bg-hover)] border-b border-[var(--wa-border)] text-left transition-colors cursor-pointer"
            >
              <Avatar
                src={userProfile.photoURL}
                name={userProfile.displayName}
                size="xl"
                colorSeed={userProfile.uid}
              />
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-semibold text-[var(--wa-text-primary)] truncate">
                  {userProfile.displayName}
                </h3>
                <p className="text-xs text-[var(--wa-text-secondary)] truncate mt-0.5">
                  {userProfile.about}
                </p>
              </div>
            </button>

            {/* Menu Items */}
            <div className="divide-y divide-[var(--wa-border)]/50">
              {[
                {
                  id: 'account' as const,
                  icon: KeyRound,
                  title: 'Account',
                  sub: 'Security notifications, change password',
                },
                {
                  id: 'privacy' as const,
                  icon: Lock,
                  title: 'Privacy',
                  sub: 'Last seen, profile photo, read receipts',
                },
                {
                  id: 'chats' as const,
                  icon: MessageSquare,
                  title: 'Chats',
                  sub: 'Theme, wallpapers, font size, enter is send',
                },
                {
                  id: 'notifications' as const,
                  icon: Bell,
                  title: 'Notifications',
                  sub: 'Message sounds, desktop alerts',
                },
                {
                  id: 'help' as const,
                  icon: HelpCircle,
                  title: 'Help',
                  sub: 'App info, Firebase status',
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPage(item.id)}
                    className="w-full px-6 py-4 flex items-center gap-5 hover:bg-[var(--wa-bg-hover)] text-left transition-colors cursor-pointer"
                  >
                    <Icon className="w-5 h-5 text-[var(--wa-text-secondary)] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[15px] text-[var(--wa-text-primary)]">{item.title}</p>
                      <p className="text-xs text-[var(--wa-text-secondary)] truncate">{item.sub}</p>
                    </div>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={logout}
                className="w-full px-6 py-4 flex items-center gap-5 hover:bg-red-500/5 text-left text-red-500 transition-colors cursor-pointer"
              >
                <LogOut className="w-5 h-5 shrink-0" />
                <span className="text-[15px] font-medium">Log out</span>
              </button>
            </div>
          </div>
        )}

        {page === 'profile' && (
          <div className="p-6 space-y-6 animate-wa-slide-up">
            {/* Avatar */}
            <div className="flex flex-col items-center">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="relative group rounded-full overflow-hidden cursor-pointer"
              >
                <Avatar
                  src={userProfile.photoURL}
                  name={userProfile.displayName}
                  size="2xl"
                  colorSeed={userProfile.uid}
                />
                <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white text-xs gap-1">
                  <Camera className="w-6 h-6" />
                  <span>CHANGE PHOTO</span>
                </div>
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                className="hidden"
              />
            </div>

            {/* Name */}
            <div className="space-y-1.5">
              <span className="text-xs font-medium text-[#4f46e5]">Your name</span>
              {editingName ? (
                <div className="flex items-center gap-2 border-b-2 border-[#4f46e5] pb-1">
                  <input
                    type="text"
                    autoFocus
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && saveName()}
                    className="flex-1 bg-transparent text-[15px] text-[var(--wa-text-primary)] outline-none"
                  />
                  <button
                    type="button"
                    onClick={saveName}
                    className="p-1 text-[#4f46e5] cursor-pointer"
                  >
                    <Check className="w-5 h-5" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-between py-1">
                  <span className="text-[15px] text-[var(--wa-text-primary)]">
                    {userProfile.displayName}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setNameInput(userProfile.displayName);
                      setEditingName(true);
                    }}
                    className="p-1.5 text-[var(--wa-text-secondary)] hover:text-[#4f46e5] cursor-pointer"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                </div>
              )}
              <p className="text-xs text-[var(--wa-text-muted)]">
                This is not your username or pin. This name will be visible to your Kairo contacts.
              </p>
            </div>

            {/* About */}
            <div className="space-y-2">
              <span className="text-xs font-medium text-[#4f46e5]">About</span>
              {editingAbout ? (
                <div className="flex items-center gap-2 border-b-2 border-[#4f46e5] pb-1">
                  <input
                    type="text"
                    autoFocus
                    value={aboutInput}
                    onChange={(e) => setAboutInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && saveAbout()}
                    className="flex-1 bg-transparent text-[15px] text-[var(--wa-text-primary)] outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => saveAbout()}
                    className="p-1 text-[#4f46e5] cursor-pointer"
                  >
                    <Check className="w-5 h-5" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-between py-1">
                  <span className="text-[15px] text-[var(--wa-text-primary)]">
                    {userProfile.about}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setAboutInput(userProfile.about);
                      setEditingAbout(true);
                    }}
                    className="p-1.5 text-[var(--wa-text-secondary)] hover:text-[#4f46e5] cursor-pointer"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                </div>
              )}

              <div className="pt-2 space-y-1">
                <span className="text-xs text-[var(--wa-text-secondary)]">Quick presets</span>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {ABOUT_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => saveAbout(preset)}
                      className={`px-2.5 py-1 rounded-full text-xs transition-colors cursor-pointer ${
                        userProfile.about === preset
                          ? 'bg-[#4f46e5] text-white'
                          : 'bg-[var(--wa-bg-search)] text-[var(--wa-text-secondary)] hover:bg-[var(--wa-bg-hover)]'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {page === 'chats' && (
          <div className="p-6 space-y-6 animate-wa-slide-up">
            {/* Theme */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#4f46e5] uppercase tracking-wider">
                <Palette className="w-4 h-4" />
                <span>Theme</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'light', label: 'Light', icon: Sun },
                    { id: 'dark', label: 'Dark', icon: Moon },
                    { id: 'system', label: 'System', icon: Monitor },
                  ] as { id: ThemeMode; label: string; icon: React.ElementType }[]
                ).map((t) => {
                  const Icon = t.icon;
                  const active = settings.theme === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => updateSettings({ theme: t.id })}
                      className={`py-3 px-2 rounded-xl border flex flex-col items-center gap-1.5 text-xs font-medium transition-all cursor-pointer ${
                        active
                          ? 'border-[#4f46e5] bg-[#4f46e5]/10 text-[#4f46e5]'
                          : 'border-[var(--wa-border)] text-[var(--wa-text-secondary)] hover:bg-[var(--wa-bg-hover)]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Wallpaper */}
            <div className="space-y-3">
              <span className="text-xs font-semibold text-[#4f46e5] uppercase tracking-wider block">
                Chat Wallpaper
              </span>
              <div className="grid grid-cols-3 gap-2.5">
                {WALLPAPER_OPTIONS.map((wp) => {
                  const active = settings.wallpaper === wp.id;
                  return (
                    <button
                      key={wp.id}
                      type="button"
                      onClick={() => updateSettings({ wallpaper: wp.id })}
                      className={`p-2 rounded-xl border text-center transition-all cursor-pointer ${
                        active
                          ? 'border-[#4f46e5] ring-2 ring-[#4f46e5]/30'
                          : 'border-[var(--wa-border)] hover:border-[var(--wa-border-strong)]'
                      }`}
                    >
                      <div
                        className="w-full h-10 rounded-lg mb-1.5 border border-black/10"
                        style={{
                          background: `linear-gradient(135deg, ${wp.lightBg} 50%, ${wp.darkBg} 50%)`,
                        }}
                      />
                      <span className="text-[11px] font-medium text-[var(--wa-text-primary)]">
                        {wp.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between pt-2">
                <div>
                  <p className="text-sm text-[var(--wa-text-primary)]">Chat Pattern</p>
                  <p className="text-xs text-[var(--wa-text-secondary)]">
                    Show subtle background pattern
                  </p>
                </div>
                <Toggle
                  checked={settings.showDoodle}
                  onChange={(val) => updateSettings({ showDoodle: val })}
                />
              </div>
            </div>

            {/* Behavior & Font Size */}
            <div className="space-y-4 pt-2 border-t border-[var(--wa-border)]">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-[var(--wa-text-primary)]">Enter is send</p>
                  <p className="text-xs text-[var(--wa-text-secondary)]">
                    Enter key will send your message
                  </p>
                </div>
                <Toggle
                  checked={settings.enterIsSend}
                  onChange={(val) => updateSettings({ enterIsSend: val })}
                />
              </div>

              <div>
                <p className="text-sm text-[var(--wa-text-primary)] mb-2">Font size</p>
                <div className="grid grid-cols-3 gap-2">
                  {(['small', 'medium', 'large'] as FontSizeOption[]).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => updateSettings({ fontSize: sz })}
                      className={`py-2 rounded-lg text-xs font-medium capitalize border transition-colors cursor-pointer ${
                        settings.fontSize === sz
                          ? 'border-[#4f46e5] bg-[#4f46e5]/10 text-[#4f46e5]'
                          : 'border-[var(--wa-border)] text-[var(--wa-text-secondary)]'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={resetSettings}
              className="w-full py-2.5 rounded-xl border border-[var(--wa-border)] text-xs font-medium text-[var(--wa-text-secondary)] hover:bg-[var(--wa-bg-hover)] flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset appearance to defaults
            </button>
          </div>
        )}

        {page === 'privacy' && (
          <div className="p-6 space-y-5 animate-wa-slide-up">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-[var(--wa-text-primary)]">Read receipts</p>
                <p className="text-xs text-[var(--wa-text-secondary)] mt-0.5">
                  If turned off, you won&apos;t send or receive read receipts (blue ticks).
                </p>
              </div>
              <Toggle
                checked={settings.readReceipts}
                onChange={(val) => updateSettings({ readReceipts: val })}
              />
            </div>

            <div className="pt-4 border-t border-[var(--wa-border)] space-y-2">
              <p className="text-sm font-medium text-[var(--wa-text-primary)]">
                Last seen and online
              </p>
              <div className="space-y-1.5">
                {(['everyone', 'contacts', 'nobody'] as const).map((opt) => (
                  <label
                    key={opt}
                    className="flex items-center gap-3 py-1.5 cursor-pointer text-sm text-[var(--wa-text-primary)] capitalize"
                  >
                    <input
                      type="radio"
                      name="lastSeen"
                      checked={settings.lastSeenVisible === opt}
                      onChange={() => updateSettings({ lastSeenVisible: opt })}
                      className="accent-[#4f46e5]"
                    />
                    {opt}
                  </label>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-[var(--wa-border)] space-y-2">
              <p className="text-sm font-medium text-[var(--wa-text-primary)]">Profile photo</p>
              <div className="space-y-1.5">
                {(['everyone', 'contacts', 'nobody'] as const).map((opt) => (
                  <label
                    key={opt}
                    className="flex items-center gap-3 py-1.5 cursor-pointer text-sm text-[var(--wa-text-primary)] capitalize"
                  >
                    <input
                      type="radio"
                      name="profilePhoto"
                      checked={settings.profilePhotoVisible === opt}
                      onChange={() => updateSettings({ profilePhotoVisible: opt })}
                      className="accent-[#4f46e5]"
                    />
                    {opt}
                  </label>
                ))}
              </div>
            </div>
          </div>
        )}

        {page === 'notifications' && (
          <div className="p-6 space-y-5 animate-wa-slide-up">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Volume2 className="w-5 h-5 text-[var(--wa-text-secondary)]" />
                <div>
                  <p className="text-sm font-medium text-[var(--wa-text-primary)]">
                    Conversation tones
                  </p>
                  <p className="text-xs text-[var(--wa-text-secondary)]">
                    Play sounds for incoming and outgoing messages
                  </p>
                </div>
              </div>
              <Toggle
                checked={settings.messageSounds}
                onChange={(val) => updateSettings({ messageSounds: val })}
              />
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-[var(--wa-border)]">
              <div className="flex items-center gap-3">
                <Bell className="w-5 h-5 text-[var(--wa-text-secondary)]" />
                <div>
                  <p className="text-sm font-medium text-[var(--wa-text-primary)]">
                    Desktop alerts
                  </p>
                  <p className="text-xs text-[var(--wa-text-secondary)]">
                    Show notifications for new messages
                  </p>
                </div>
              </div>
              <Toggle
                checked={settings.desktopNotifications}
                onChange={async (val) => {
                  if (val && 'Notification' in window) {
                    await Notification.requestPermission();
                  }
                  updateSettings({ desktopNotifications: val });
                }}
              />
            </div>
          </div>
        )}

        {page === 'account' && (
          <div className="p-6 space-y-5 animate-wa-slide-up">
            <div className="p-4 rounded-xl bg-[var(--wa-bg-search)] space-y-1">
              <span className="text-xs text-[var(--wa-text-secondary)]">Signed in email</span>
              <p className="text-sm font-medium text-[var(--wa-text-primary)]">
                {userProfile.email}
              </p>
              <span className="inline-block text-[11px] text-[#4f46e5] font-medium">
                Firebase Authenticated
              </span>
            </div>

            {userProfile.email && (
              <button
                type="button"
                onClick={async () => {
                  await resetPassword(userProfile.email!);
                  setResetSent(true);
                }}
                className="w-full py-2.5 px-4 rounded-xl border border-[var(--wa-border-strong)] hover:bg-[var(--wa-bg-hover)] text-sm font-medium text-[var(--wa-text-primary)] transition-colors cursor-pointer"
              >
                {resetSent ? 'Password reset email sent ✓' : 'Send password reset email'}
              </button>
            )}

            <button
              type="button"
              onClick={logout}
              className="w-full py-2.5 px-4 rounded-xl bg-red-500/10 hover:bg-red-500/15 text-red-500 text-sm font-semibold transition-colors cursor-pointer"
            >
              Log out
            </button>
          </div>
        )}

        {page === 'help' && (
          <div className="p-6 space-y-4 animate-wa-slide-up text-sm text-[var(--wa-text-secondary)]">
            <div className="p-4 rounded-xl bg-[var(--wa-bg-search)] space-y-1.5">
              <h4 className="font-semibold text-[var(--wa-text-primary)]">Kairo</h4>
              <p className="text-xs">
                Built with React, TypeScript, Tailwind CSS, and Firebase (Auth, Firestore &amp;
                Analytics).
              </p>
              <p className="text-xs text-[#4f46e5]">
                Responsive for Desktop, Tablet &amp; Mobile
              </p>
            </div>
            <p className="text-xs leading-relaxed">
              Tip: On Firebase Console, make sure Email/Password Authentication and Cloud Firestore
              are enabled so multiple accounts can chat with each other in real time.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
