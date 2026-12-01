import React, { useMemo, useState } from 'react';
import { ArrowLeft, Check, Mail, Search, Users, X } from 'lucide-react';
import { useChat } from '../../context/ChatContext';
import { Avatar } from '../icons/KairoIcons';

interface NewChatDrawerProps {
  open: boolean;
  initialGroupMode?: boolean;
  onClose: () => void;
}

export const NewChatDrawer: React.FC<NewChatDrawerProps> = ({
  open,
  initialGroupMode = false,
  onClose,
}) => {
  const { users, createOrOpenDirectChat, findUserByEmail, createGroupChat } = useChat();
  const [search, setSearch] = useState('');
  const [groupMode, setGroupMode] = useState(initialGroupMode);
  const [selectedUids, setSelectedUids] = useState<string[]>([]);
  const [groupName, setGroupName] = useState('');
  const [lookupMsg, setLookupMsg] = useState<string | null>(null);
  const [lookingUp, setLookingUp] = useState(false);

  React.useEffect(() => {
    setGroupMode(initialGroupMode);
    setSelectedUids([]);
    setGroupName('');
    setSearch('');
    setLookupMsg(null);
  }, [initialGroupMode, open]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.displayName.toLowerCase().includes(q) ||
        (u.phoneNumber || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        u.about.toLowerCase().includes(q)
    );
  }, [users, search]);

  if (!open) return null;

  const toggleSelect = (uid: string) => {
    setSelectedUids((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const handleCreateGroup = async () => {
    if (selectedUids.length === 0 || !groupName.trim()) return;
    await createGroupChat(groupName, selectedUids);
    onClose();
  };

  const isEmailInput = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(search.trim());

  const handleFindByEmail = async () => {
    setLookingUp(true);
    setLookupMsg(null);
    try {
      const found = await findUserByEmail(search);
      if (found) {
        await createOrOpenDirectChat(found);
        onClose();
      } else {
        setLookupMsg(`No account found for ${search.trim()}. Ask them to sign up first.`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not look up user.';
      setLookupMsg(msg);
    } finally {
      setLookingUp(false);
    }
  };

  return (
    <div className="absolute inset-0 z-30 bg-[var(--wa-bg-panel)] flex flex-col animate-wa-slide-left">
      {/* Header */}
      <header className="h-[88px] bg-[#3730a3] dark:bg-[var(--wa-bg-panel-header)] text-white px-4 pb-3.5 flex items-end gap-4 shrink-0">
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 -ml-1.5 rounded-full hover:bg-white/10 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h2 className="text-lg font-semibold">
            {groupMode ? 'New group' : 'New chat'}
          </h2>
          {groupMode && (
            <p className="text-xs text-white/80">
              {selectedUids.length} selected
            </p>
          )}
        </div>
      </header>

      {/* Search */}
      <div className="p-3 border-b border-[var(--wa-border)]">
        <div className="relative flex items-center">
          <Search className="w-4 h-4 text-[var(--wa-text-secondary)] absolute left-3.5" />
          <input
            type="text"
            autoFocus
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              if (lookupMsg) setLookupMsg(null);
            }}
            placeholder="Search name or enter email"
            className="w-full pl-10 pr-8 py-2 rounded-xl bg-[var(--wa-bg-search)] text-sm text-[var(--wa-text-primary)] placeholder:text-[var(--wa-text-muted)] outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-2.5 text-[var(--wa-text-secondary)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {groupMode && (
          <div className="mt-3">
            <input
              type="text"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="Group subject (required)"
              className="w-full px-3.5 py-2 rounded-xl bg-[var(--wa-bg-search)] text-sm text-[var(--wa-text-primary)] placeholder:text-[var(--wa-text-muted)] border border-transparent focus:border-[#4f46e5] outline-none"
            />
          </div>
        )}
      </div>

      {/* Quick Add by Email */}
      {!groupMode && isEmailInput && (
        <div className="border-b border-[var(--wa-border)]">
          <button
            type="button"
            disabled={lookingUp}
            onClick={handleFindByEmail}
            className="w-full flex items-center gap-3 px-4 py-3 hover:bg-[var(--wa-bg-hover)] transition-colors text-left cursor-pointer"
          >
            <div className="w-10 h-10 rounded-full bg-[#4f46e5]/15 text-[#4f46e5] flex items-center justify-center shrink-0">
              <Mail className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[13.5px] font-medium text-[var(--wa-text-primary)] truncate">
                {lookingUp ? 'Searching...' : `Chat with ${search.trim()}`}
              </p>
              <p className="text-[11px] text-[var(--wa-text-secondary)]">
                Look up user by email address
              </p>
            </div>
          </button>
          {lookupMsg && (
            <p className="px-4 pb-2.5 text-xs text-amber-600 dark:text-amber-400">{lookupMsg}</p>
          )}
        </div>
      )}

      {/* Quick Toggle New Group */}
      {!groupMode && (
        <button
          type="button"
          onClick={() => setGroupMode(true)}
          className="flex items-center gap-3.5 px-4 py-3.5 hover:bg-[var(--wa-bg-hover)] border-b border-[var(--wa-border)] transition-colors cursor-pointer"
        >
          <div className="w-11 h-11 rounded-full bg-[#4f46e5] text-white flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <span className="text-[15px] font-medium text-[var(--wa-text-primary)]">
            New group
          </span>
        </button>
      )}

      {/* User List */}
      <div className="flex-1 overflow-y-auto wa-scrollbar">
        <div className="px-4 py-2.5 text-xs font-semibold text-[#4f46e5] uppercase tracking-wider">
          Contacts on Kairo ({filteredUsers.length})
        </div>

        {filteredUsers.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-[var(--wa-text-secondary)]">
            No contacts found. Invite friends to sign up!
          </div>
        ) : (
          filteredUsers.map((user) => {
            const isSelected = selectedUids.includes(user.uid);
            return (
              <button
                key={user.uid}
                type="button"
                onClick={async () => {
                  if (groupMode) {
                    toggleSelect(user.uid);
                  } else {
                    await createOrOpenDirectChat(user);
                    onClose();
                  }
                }}
                className="w-full flex items-center gap-3.5 px-4 py-3 hover:bg-[var(--wa-bg-hover)] transition-colors text-left cursor-pointer"
              >
                <div className="relative">
                  <Avatar
                    src={user.photoURL}
                    name={user.displayName}
                    size="md"
                    isOnline={user.isOnline}
                    colorSeed={user.uid}
                  />
                  {groupMode && isSelected && (
                    <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-[#4f46e5] text-white flex items-center justify-center ring-2 ring-[var(--wa-bg-panel)] animate-wa-pop">
                      <Check className="w-3 h-3" />
                    </span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-[15px] font-medium text-[var(--wa-text-primary)] truncate">
                    {user.displayName}
                  </h4>
                  <p className="text-xs text-[var(--wa-text-secondary)] truncate">
                    {user.about || user.phoneNumber || user.email}
                  </p>
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* Create Group FAB */}
      {groupMode && selectedUids.length > 0 && (
        <div className="p-4 border-t border-[var(--wa-border)] bg-[var(--wa-bg-panel-header)] flex justify-end">
          <button
            type="button"
            disabled={!groupName.trim()}
            onClick={handleCreateGroup}
            className="px-5 py-2.5 rounded-full bg-[#4f46e5] hover:bg-[#4338ca] disabled:opacity-50 text-white text-sm font-semibold flex items-center gap-2 shadow-md transition-all cursor-pointer"
          >
            <Check className="w-4 h-4" />
            Create Group
          </button>
        </div>
      )}
    </div>
  );
};
