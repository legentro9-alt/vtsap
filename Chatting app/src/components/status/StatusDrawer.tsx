import React, { useEffect, useState } from 'react';
import { ArrowLeft, Plus, Send, X } from 'lucide-react';
import { addDoc, collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../context/AuthContext';
import { Avatar } from '../icons/KairoIcons';
import type { StatusUpdate } from '../../types/chat';
import { formatChatListTime } from '../../utils/formatters';

interface StatusDrawerProps {
  open: boolean;
  onClose: () => void;
}

const STATUS_COLORS = ['#3730a3', '#5b21b6', '#be185d', '#1d4ed8', '#b45309', '#374151'];

export const StatusDrawer: React.FC<StatusDrawerProps> = ({ open, onClose }) => {
  const { userProfile } = useAuth();
  const [statuses, setStatuses] = useState<StatusUpdate[]>([]);
  const [creating, setCreating] = useState(false);
  const [newText, setNewText] = useState('');
  const [bgIndex, setBgIndex] = useState(0);
  const [viewing, setViewing] = useState<StatusUpdate | null>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!userProfile) return;
    const q = query(collection(db, 'statuses'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: StatusUpdate[] = [];
        const cutoff = Date.now() - 24 * 60 * 60 * 1000;
        snap.forEach((d) => {
          const data = { ...(d.data() as StatusUpdate), id: d.id };
          if (data.createdAt >= cutoff) list.push(data);
        });
        setStatuses(list);
      },
      () => {}
    );
    return () => unsub();
  }, [userProfile]);

  useEffect(() => {
    if (!viewing) return;
    setProgress(0);
    const interval = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          setViewing(null);
          return 0;
        }
        return p + 2;
      });
    }, 80);
    return () => clearInterval(interval);
  }, [viewing]);

  if (!open || !userProfile) return null;

  const handlePublish = async () => {
    if (!newText.trim()) return;
    const item: Omit<StatusUpdate, 'id'> = {
      uid: userProfile.uid,
      userName: userProfile.displayName,
      userAvatar: userProfile.photoURL,
      userColor: userProfile.avatarColor,
      text: newText.trim(),
      bgColor: STATUS_COLORS[bgIndex],
      createdAt: Date.now(),
      viewedBy: [],
    };
    setNewText('');
    setCreating(false);
    await addDoc(collection(db, 'statuses'), item).catch(() => {});
  };

  return (
    <div className="absolute inset-0 z-30 bg-[var(--wa-bg-panel)] flex flex-col animate-wa-slide-left">
      <header className="h-[88px] bg-[#3730a3] dark:bg-[var(--wa-bg-panel-header)] text-white px-4 pb-3.5 flex items-end gap-4 shrink-0">
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 -ml-1.5 rounded-full hover:bg-white/10 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h2 className="text-lg font-semibold">Status</h2>
      </header>

      <div className="flex-1 overflow-y-auto wa-scrollbar">
        {/* My Status */}
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="w-full px-5 py-4 flex items-center gap-3.5 hover:bg-[var(--wa-bg-hover)] border-b border-[var(--wa-border)] text-left transition-colors cursor-pointer"
        >
          <div className="relative">
            <Avatar
              src={userProfile.photoURL}
              name={userProfile.displayName}
              size="lg"
              colorSeed={userProfile.uid}
            />
            <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-[#4f46e5] text-white flex items-center justify-center ring-2 ring-[var(--wa-bg-panel)]">
              <Plus className="w-3.5 h-3.5" />
            </span>
          </div>
          <div>
            <h3 className="text-[15px] font-medium text-[var(--wa-text-primary)]">My status</h3>
            <p className="text-xs text-[var(--wa-text-secondary)]">Tap to add status update</p>
          </div>
        </button>

        {/* Recent Updates */}
        <div className="px-5 py-3 text-xs font-semibold text-[#4f46e5] uppercase tracking-wider">
          Recent updates
        </div>

        {statuses.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-[var(--wa-text-secondary)]">
            No status updates yet. Create one above!
          </p>
        ) : (
          statuses.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setViewing(st)}
              className="w-full px-5 py-3 flex items-center gap-3.5 hover:bg-[var(--wa-bg-hover)] text-left transition-colors cursor-pointer"
            >
              <div className="p-0.5 rounded-full ring-2 ring-[#4f46e5]">
                <Avatar
                  src={st.userAvatar}
                  name={st.userName}
                  size="md"
                  colorSeed={st.uid}
                />
              </div>
              <div className="min-w-0 flex-1">
                <h4 className="text-[15px] font-medium text-[var(--wa-text-primary)] truncate">
                  {st.uid === userProfile.uid ? 'My status' : st.userName}
                </h4>
                <p className="text-xs text-[var(--wa-text-secondary)]">
                  {formatChatListTime(st.createdAt)}
                </p>
              </div>
            </button>
          ))
        )}
      </div>

      {/* Create Status Modal */}
      {creating && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center p-6 animate-wa-pop"
          style={{ backgroundColor: STATUS_COLORS[bgIndex] }}
        >
          <div className="absolute top-4 left-4 right-4 flex items-center justify-between text-white">
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="p-2 rounded-full bg-black/20 hover:bg-black/30 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setBgIndex((i) => (i + 1) % STATUS_COLORS.length)}
              className="px-3 py-1.5 rounded-full bg-black/20 hover:bg-black/30 text-xs font-medium cursor-pointer"
            >
              Change color
            </button>
          </div>

          <textarea
            autoFocus
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            placeholder="Type a status..."
            maxLength={200}
            rows={4}
            className="w-full max-w-lg bg-transparent text-white placeholder:text-white/60 text-2xl sm:text-3xl font-medium text-center outline-none resize-none"
          />

          {newText.trim() && (
            <button
              type="button"
              onClick={handlePublish}
              className="mt-6 w-14 h-14 rounded-full bg-white text-[#3730a3] flex items-center justify-center shadow-xl hover:scale-105 active:scale-95 transition-transform cursor-pointer"
            >
              <Send className="w-6 h-6 ml-0.5" />
            </button>
          )}
        </div>
      )}

      {/* View Status Modal */}
      {viewing && (
        <div
          onClick={() => setViewing(null)}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center p-6 animate-wa-pop"
          style={{ backgroundColor: viewing.bgColor }}
        >
          {/* Progress Bar */}
          <div className="absolute top-4 left-4 right-4 max-w-xl mx-auto">
            <div className="w-full h-1 bg-white/30 rounded-full overflow-hidden mb-3">
              <div
                className="h-full bg-white transition-all duration-75"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-white">
              <div className="flex items-center gap-3">
                <Avatar
                  src={viewing.userAvatar}
                  name={viewing.userName}
                  size="sm"
                  colorSeed={viewing.uid}
                />
                <div>
                  <p className="text-sm font-semibold">{viewing.userName}</p>
                  <p className="text-[11px] text-white/75">
                    {formatChatListTime(viewing.createdAt)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewing(null)}
                className="p-1.5 rounded-full bg-black/20 hover:bg-black/30 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <p className="max-w-lg text-white text-2xl sm:text-3xl font-medium text-center leading-relaxed">
            {viewing.text}
          </p>
        </div>
      )}
    </div>
  );
};
