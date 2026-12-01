import React, { useMemo, useState } from 'react';
import {
  Archive,
  BellOff,
  CircleDashed,
  LogOut,
  MessageSquarePlus,
  MoreVertical,
  Pin,
  Search,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useChat } from '../../context/ChatContext';
import { Avatar, MessageTickIcon } from '../icons/KairoIcons';
import { formatChatListTime } from '../../utils/formatters';
import type { Chat } from '../../types/chat';

interface ChatListProps {
  onOpenNewChat: (groupMode?: boolean) => void;
  onOpenSettings: () => void;
  onOpenStatus: () => void;
}

type FilterTab = 'all' | 'unread' | 'groups' | 'archived';

export const ChatList: React.FC<ChatListProps> = ({
  onOpenNewChat,
  onOpenSettings,
  onOpenStatus,
}) => {
  const { userProfile, logout } = useAuth();
  const {
    chats,
    activeChatId,
    setActiveChatId,
    getOtherParticipant,
    isOtherUserTyping,
    togglePinChat,
    toggleMuteChat,
    toggleArchiveChat,
  } = useChat();

  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<FilterTab>('all');
  const [menuOpen, setMenuOpen] = useState(false);
  const [chatMenuId, setChatMenuId] = useState<string | null>(null);

  const filteredChats = useMemo(() => {
    if (!userProfile) return [];

    return chats
      .filter((chat) => {
        const isArchived = chat.archivedBy?.includes(userProfile.uid);
        if (filter === 'archived') return isArchived;
        if (isArchived) return false;

        if (filter === 'unread') {
          return (chat.unreadCount?.[userProfile.uid] || 0) > 0;
        }
        if (filter === 'groups') {
          return Boolean(chat.isGroup);
        }
        return true;
      })
      .filter((chat) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        if (chat.isGroup) {
          return (chat.groupName || '').toLowerCase().includes(q);
        }
        const other = getOtherParticipant(chat);
        return (
          (other?.displayName || '').toLowerCase().includes(q) ||
          (other?.phoneNumber || '').toLowerCase().includes(q) ||
          (other?.email || '').toLowerCase().includes(q) ||
          (chat.lastMessage?.text || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const aPinned = a.pinnedBy?.includes(userProfile.uid) ? 1 : 0;
        const bPinned = b.pinnedBy?.includes(userProfile.uid) ? 1 : 0;
        if (aPinned !== bPinned) return bPinned - aPinned;
        return (b.updatedAt || 0) - (a.updatedAt || 0);
      });
  }, [chats, filter, searchQuery, userProfile, getOtherParticipant]);

  const archivedCount = useMemo(() => {
    if (!userProfile) return 0;
    return chats.filter((c) => c.archivedBy?.includes(userProfile.uid)).length;
  }, [chats, userProfile]);

  const renderChatRow = (chat: Chat) => {
    if (!userProfile) return null;
    const other = getOtherParticipant(chat);
    const title = chat.isGroup ? chat.groupName || 'Group Chat' : other?.displayName || 'User';
    const avatarSrc = chat.isGroup ? chat.groupAvatar : other?.photoURL;
    const isOnline = !chat.isGroup && Boolean(other?.isOnline);
    const unread = chat.unreadCount?.[userProfile.uid] || 0;
    const isPinned = chat.pinnedBy?.includes(userProfile.uid);
    const isMuted = chat.mutedBy?.includes(userProfile.uid);
    const isArchived = chat.archivedBy?.includes(userProfile.uid);
    const isActive = chat.id === activeChatId;
    const typing = isOtherUserTyping(chat);

    return (
      <div
        key={chat.id}
        onClick={() => setActiveChatId(chat.id)}
        className={`group relative flex items-center gap-2.5 px-3 py-2.5 cursor-pointer transition-colors border-b border-[var(--wa-border)]/50 ${
          isActive
            ? 'bg-[var(--wa-bg-active)]'
            : 'hover:bg-[var(--wa-bg-hover)]'
        }`}
      >
        <Avatar
          src={avatarSrc}
          name={title}
          size="md"
          isOnline={isOnline}
          colorSeed={other?.uid || chat.id}
        />

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[14px] font-medium text-[var(--wa-text-primary)] truncate">
              {title}
            </h3>
            <span
              className={`text-[10.5px] shrink-0 ${
                unread > 0 ? 'text-[#4f46e5] font-semibold' : 'text-[var(--wa-text-secondary)]'
              }`}
            >
              {chat.lastMessage?.createdAt ? formatChatListTime(chat.lastMessage.createdAt) : ''}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 mt-0.5">
            <div className="flex items-center gap-1 min-w-0 flex-1">
              {typing ? (
                <span className="text-[12px] font-medium text-[#4f46e5] flex items-center gap-1">
                  <span>typing</span>
                  <span className="inline-flex items-center gap-0.5">
                    <span className="w-1 h-1 rounded-full bg-[#4f46e5] wa-typing-dot" />
                    <span className="w-1 h-1 rounded-full bg-[#4f46e5] wa-typing-dot" />
                    <span className="w-1 h-1 rounded-full bg-[#4f46e5] wa-typing-dot" />
                  </span>
                </span>
              ) : (
                <>
                  {chat.lastMessage?.senderId === userProfile.uid && (
                    <MessageTickIcon status={chat.lastMessage.status} />
                  )}
                  <p className="text-[12.5px] text-[var(--wa-text-secondary)] truncate">
                    {chat.lastMessage?.text || 'No messages yet'}
                  </p>
                </>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {isMuted && <BellOff className="w-3.5 h-3.5 text-[var(--wa-text-muted)]" />}
              {isPinned && <Pin className="w-3.5 h-3.5 text-[var(--wa-text-muted)] rotate-45" />}
              {unread > 0 && (
                <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#4f46e5] text-white text-[11px] font-semibold flex items-center justify-center animate-wa-pop">
                  {unread}
                </span>
              )}

              {/* Quick action menu trigger */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setChatMenuId(chatMenuId === chat.id ? null : chat.id);
                }}
                className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1 rounded-full hover:bg-black/10 dark:hover:bg-white/10 text-[var(--wa-text-secondary)] transition-opacity cursor-pointer"
                aria-label="Chat options"
              >
                <MoreVertical className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Context dropdown */}
        {chatMenuId === chat.id && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute right-4 top-12 z-30 w-44 py-1.5 rounded-xl bg-[var(--wa-bg-dropdown)] border border-[var(--wa-border)] shadow-xl animate-wa-pop"
          >
            <button
              type="button"
              onClick={() => {
                togglePinChat(chat.id);
                setChatMenuId(null);
              }}
              className="w-full px-4 py-2 text-left text-sm text-[var(--wa-text-primary)] hover:bg-[var(--wa-bg-hover)] flex items-center gap-2.5 cursor-pointer"
            >
              <Pin className="w-4 h-4 text-[var(--wa-text-secondary)]" />
              {isPinned ? 'Unpin chat' : 'Pin chat'}
            </button>
            <button
              type="button"
              onClick={() => {
                toggleMuteChat(chat.id);
                setChatMenuId(null);
              }}
              className="w-full px-4 py-2 text-left text-sm text-[var(--wa-text-primary)] hover:bg-[var(--wa-bg-hover)] flex items-center gap-2.5 cursor-pointer"
            >
              <BellOff className="w-4 h-4 text-[var(--wa-text-secondary)]" />
              {isMuted ? 'Unmute notifications' : 'Mute notifications'}
            </button>
            <button
              type="button"
              onClick={() => {
                toggleArchiveChat(chat.id);
                setChatMenuId(null);
              }}
              className="w-full px-4 py-2 text-left text-sm text-[var(--wa-text-primary)] hover:bg-[var(--wa-bg-hover)] flex items-center gap-2.5 cursor-pointer"
            >
              <Archive className="w-4 h-4 text-[var(--wa-text-secondary)]" />
              {isArchived ? 'Unarchive chat' : 'Archive chat'}
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className="flex flex-col h-full w-full bg-[var(--wa-bg-panel)] border-r border-[var(--wa-border)] select-none"
      onClick={() => {
        if (menuOpen) setMenuOpen(false);
        if (chatMenuId) setChatMenuId(null);
      }}
    >
      {/* Top Header */}
      <header className="h-[52px] px-3.5 bg-[var(--wa-bg-panel-header)] flex items-center justify-between shrink-0 pt-safe">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onOpenSettings}
            className="rounded-full hover:opacity-90 transition-opacity cursor-pointer"
            title="Profile & Settings"
          >
            <Avatar
              src={userProfile?.photoURL}
              name={userProfile?.displayName || 'Me'}
              size="sm"
              colorSeed={userProfile?.uid}
            />
          </button>
          <div className="min-w-0">
            <h1 className="text-[15px] font-bold text-[var(--wa-text-primary)] truncate">
              Chats
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onOpenStatus}
            title="Status Updates"
            className="p-2 rounded-full text-[var(--wa-text-secondary)] hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <CircleDashed className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => onOpenNewChat(false)}
            title="New Chat"
            className="p-2 rounded-full text-[var(--wa-text-secondary)] hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <MessageSquarePlus className="w-5 h-5" />
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setMenuOpen((v) => !v);
              }}
              title="Menu"
              className="p-2 rounded-full text-[var(--wa-text-secondary)] hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              <MoreVertical className="w-5 h-5" />
            </button>

            {menuOpen && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute right-0 top-11 z-40 w-48 py-1.5 rounded-xl bg-[var(--wa-bg-dropdown)] border border-[var(--wa-border)] shadow-xl animate-wa-pop"
              >
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenNewChat(true);
                  }}
                  className="w-full px-4 py-2.5 text-left text-sm text-[var(--wa-text-primary)] hover:bg-[var(--wa-bg-hover)] flex items-center gap-3 cursor-pointer"
                >
                  <Users className="w-4 h-4 text-[var(--wa-text-secondary)]" />
                  New group
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenSettings();
                  }}
                  className="w-full px-4 py-2.5 text-left text-sm text-[var(--wa-text-primary)] hover:bg-[var(--wa-bg-hover)] flex items-center gap-3 cursor-pointer"
                >
                  <Settings className="w-4 h-4 text-[var(--wa-text-secondary)]" />
                  Settings
                </button>
                <div className="my-1 border-t border-[var(--wa-border)]" />
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    logout();
                  }}
                  className="w-full px-4 py-2.5 text-left text-sm text-red-500 hover:bg-[var(--wa-bg-hover)] flex items-center gap-3 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  Log out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Search & Filter Chips */}
      <div className="px-3 py-2 space-y-2 border-b border-[var(--wa-border)]">
        <div className="relative flex items-center">
          <Search className="w-4 h-4 text-[var(--wa-text-secondary)] absolute left-3.5 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search or start new chat"
            className="w-full pl-10 pr-9 py-2 rounded-xl bg-[var(--wa-bg-search)] text-sm text-[var(--wa-text-primary)] placeholder:text-[var(--wa-text-secondary)] outline-none focus:ring-1 focus:ring-[#4f46e5]/40 transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 p-1 rounded-full hover:bg-black/10 dark:hover:bg-white/10 text-[var(--wa-text-secondary)] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'unread', label: 'Unread' },
              { id: 'groups', label: 'Groups' },
              ...(archivedCount > 0 ? [{ id: 'archived', label: `Archived (${archivedCount})` }] : []),
            ] as { id: FilterTab; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                filter === tab.id
                  ? 'bg-[#4f46e5]/15 text-[#3730a3] dark:text-[#4f46e5]'
                  : 'bg-[var(--wa-bg-search)] text-[var(--wa-text-secondary)] hover:bg-[var(--wa-bg-hover)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Chat List */}
      <div className="flex-1 overflow-y-auto wa-scrollbar">
        {filteredChats.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full px-6 text-center py-12">
            <div className="w-14 h-14 rounded-full bg-[var(--wa-bg-search)] flex items-center justify-center mb-3">
              <MessageSquarePlus className="w-6 h-6 text-[#4f46e5]" />
            </div>
            <p className="text-sm font-medium text-[var(--wa-text-primary)]">
              {searchQuery ? 'No chats match your search' : 'No conversations yet'}
            </p>
            <p className="text-xs text-[var(--wa-text-secondary)] mt-1">
              Start a new chat to message anyone in real time.
            </p>
            <button
              type="button"
              onClick={() => onOpenNewChat(false)}
              className="mt-4 px-4 py-2 rounded-full bg-[#4f46e5] hover:bg-[#4338ca] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Start a Chat
            </button>
          </div>
        ) : (
          filteredChats.map(renderChatRow)
        )}
      </div>
    </div>
  );
};
