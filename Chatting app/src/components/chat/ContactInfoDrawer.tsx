import React from 'react';
import { BellOff, Lock, Pin, Star, Trash2, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useChat } from '../../context/ChatContext';
import { Avatar } from '../icons/KairoIcons';
import { formatLastSeen } from '../../utils/formatters';

interface ContactInfoDrawerProps {
  open: boolean;
  onClose: () => void;
}

export const ContactInfoDrawer: React.FC<ContactInfoDrawerProps> = ({ open, onClose }) => {
  const { userProfile } = useAuth();
  const {
    activeChat,
    messages,
    users,
    getOtherParticipant,
    toggleMuteChat,
    togglePinChat,
    clearChatMessages,
  } = useChat();

  if (!open || !activeChat || !userProfile) return null;

  const otherUser = getOtherParticipant(activeChat);
  const title = activeChat.isGroup
    ? activeChat.groupName || 'Group Chat'
    : otherUser?.displayName || 'User';
  const avatar = activeChat.isGroup ? activeChat.groupAvatar : otherUser?.photoURL;

  const mediaMessages = messages.filter((m) => m.type === 'image' && m.mediaUrl && !m.deletedForEveryone);
  const starredMessages = messages.filter(
    (m) => m.starredBy?.includes(userProfile.uid) && !m.deletedForEveryone
  );
  const isMuted = activeChat.mutedBy?.includes(userProfile.uid);
  const isPinned = activeChat.pinnedBy?.includes(userProfile.uid);

  return (
    <aside className="fixed inset-0 z-40 lg:static lg:z-10 lg:w-[340px] xl:w-[360px] h-full bg-[var(--wa-bg-app)] border-l border-[var(--wa-border)] flex flex-col animate-wa-slide-right shrink-0">
      <header className="h-[60px] px-4 bg-[var(--wa-bg-panel-header)] border-b border-[var(--wa-border)] flex items-center gap-4 shrink-0 pt-safe">
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-[var(--wa-text-secondary)] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
        <h2 className="text-[15.5px] font-semibold text-[var(--wa-text-primary)]">
          {activeChat.isGroup ? 'Group info' : 'Contact info'}
        </h2>
      </header>

      <div className="flex-1 overflow-y-auto wa-scrollbar space-y-2.5 pb-6">
        {/* Profile Hero */}
        <div className="bg-[var(--wa-bg-panel)] px-6 py-7 flex flex-col items-center text-center shadow-xs">
          <Avatar
            src={avatar}
            name={title}
            size="2xl"
            colorSeed={otherUser?.uid || activeChat.id}
          />
          <h3 className="mt-4 text-xl font-semibold text-[var(--wa-text-primary)]">{title}</h3>
          <p className="text-xs text-[var(--wa-text-secondary)] mt-1">
            {activeChat.isGroup
              ? `Group · ${activeChat.participants.length} participants`
              : otherUser?.isOnline
              ? 'online'
              : formatLastSeen(otherUser?.lastSeen)}
          </p>
          {!activeChat.isGroup && (otherUser?.phoneNumber || otherUser?.email) && (
            <p className="text-xs text-[var(--wa-text-muted)] mt-0.5">
              {otherUser.phoneNumber || otherUser.email}
            </p>
          )}
        </div>

        {/* About */}
        {!activeChat.isGroup && (
          <div className="bg-[var(--wa-bg-panel)] px-6 py-4 shadow-xs">
            <span className="text-xs font-medium text-[var(--wa-text-secondary)]">About</span>
            <p className="text-sm text-[var(--wa-text-primary)] mt-1">
              {otherUser?.about || 'Hey there! I am using Kairo.'}
            </p>
          </div>
        )}

        {/* Group Participants */}
        {activeChat.isGroup && (
          <div className="bg-[var(--wa-bg-panel)] px-6 py-4 shadow-xs">
            <span className="text-xs font-medium text-[var(--wa-text-secondary)]">
              {activeChat.participants.length} participants
            </span>
            <div className="mt-3 space-y-3">
              {activeChat.participants.map((uid) => {
                const u = uid === userProfile.uid ? userProfile : users.find((x) => x.uid === uid);
                if (!u) return null;
                return (
                  <div key={uid} className="flex items-center gap-3">
                    <Avatar src={u.photoURL} name={u.displayName} size="sm" colorSeed={u.uid} />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[var(--wa-text-primary)] truncate">
                        {uid === userProfile.uid ? 'You' : u.displayName}
                      </p>
                      <p className="text-xs text-[var(--wa-text-secondary)] truncate">{u.about}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Shared Media */}
        <div className="bg-[var(--wa-bg-panel)] px-6 py-4 shadow-xs">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-medium text-[var(--wa-text-secondary)]">
              Media, links and docs
            </span>
            <span className="text-xs text-[var(--wa-text-secondary)]">{mediaMessages.length}</span>
          </div>
          {mediaMessages.length === 0 ? (
            <p className="text-xs text-[var(--wa-text-muted)]">No shared photos yet</p>
          ) : (
            <div className="grid grid-cols-3 gap-1.5">
              {mediaMessages.slice(0, 6).map((m) => (
                <img
                  key={m.id}
                  src={m.mediaUrl}
                  alt="Shared media"
                  className="w-full h-20 object-cover rounded-md"
                />
              ))}
            </div>
          )}
        </div>

        {/* Starred & Encryption */}
        <div className="bg-[var(--wa-bg-panel)] shadow-xs divide-y divide-[var(--wa-border)]">
          <div className="px-6 py-3.5 flex items-center justify-between">
            <div className="flex items-center gap-3.5 text-sm text-[var(--wa-text-primary)]">
              <Star className="w-4 h-4 text-[var(--wa-text-secondary)]" />
              <span>Starred messages</span>
            </div>
            <span className="text-xs text-[var(--wa-text-secondary)]">{starredMessages.length}</span>
          </div>

          <button
            type="button"
            onClick={() => toggleMuteChat(activeChat.id)}
            className="w-full px-6 py-3.5 flex items-center justify-between hover:bg-[var(--wa-bg-hover)] transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3.5 text-sm text-[var(--wa-text-primary)]">
              <BellOff className="w-4 h-4 text-[var(--wa-text-secondary)]" />
              <span>Mute notifications</span>
            </div>
            <span className="text-xs font-medium text-[#4f46e5]">
              {isMuted ? 'Muted' : 'Off'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => togglePinChat(activeChat.id)}
            className="w-full px-6 py-3.5 flex items-center justify-between hover:bg-[var(--wa-bg-hover)] transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3.5 text-sm text-[var(--wa-text-primary)]">
              <Pin className="w-4 h-4 text-[var(--wa-text-secondary)]" />
              <span>Pin chat</span>
            </div>
            <span className="text-xs font-medium text-[#4f46e5]">
              {isPinned ? 'Pinned' : 'Off'}
            </span>
          </button>

          <div className="px-6 py-3.5 flex items-start gap-3.5">
            <Lock className="w-4 h-4 text-[#4f46e5] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm text-[var(--wa-text-primary)]">Encryption</p>
              <p className="text-xs text-[var(--wa-text-secondary)] mt-0.5">
                Messages are synced securely with Firebase.
              </p>
            </div>
          </div>
        </div>

        {/* Danger Zone */}
        <div className="bg-[var(--wa-bg-panel)] shadow-xs">
          <button
            type="button"
            onClick={() => {
              clearChatMessages(activeChat.id);
              onClose();
            }}
            className="w-full px-6 py-3.5 flex items-center gap-3.5 text-sm font-medium text-red-500 hover:bg-red-500/5 transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>Clear chat</span>
          </button>
        </div>
      </div>
    </aside>
  );
};
