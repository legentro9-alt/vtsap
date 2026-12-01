import React, { useMemo, useState } from 'react';
import { Search, Smile, Heart, Flame, Coffee, Sparkles } from 'lucide-react';

interface EmojiPickerProps {
  onSelect: (emoji: string) => void;
}

const CATEGORIES = [
  {
    id: 'recent',
    label: 'Smileys',
    icon: Smile,
    emojis: [
      '😀', '😃', '😄', '😁', '😆', '😅', '🤣', '😂', '🙂', '🙃', '😉', '😊',
      '😇', '🥰', '😍', '🤩', '😘', '😗', '😚', '😋', '😛', '😜', '🤪', '😝',
      '🤑', '🤗', '🤭', '🤫', '🤔', '🤐', '🤨', '😐', '😑', '😶', '😏', '😒',
      '🙄', '😬', '😌', '😔', '😪', '😴', '😷', '🤒', '🤕', '🤢', '🥵', '🥶',
      '🥴', '😵', '🤯', '🤠', '🥳', '😎', '🤓', '🧐', '😕', '😟', '🙁', '😮',
      '😯', '😲', '😳', '🥺', '😦', '😧', '😨', '😰', '😥', '😢', '😭', '😱',
    ],
  },
  {
    id: 'gestures',
    label: 'Gestures & Hearts',
    icon: Heart,
    emojis: [
      '👍', '👎', '👌', '🤌', '🤏', '✌️', '🤞', '🤟', '🤘', '🤙', '👈', '👉',
      '👆', '👇', '☝️', '👋', '🤚', '🖐️', '✋', '🖖', '👏', '🙌', '👐', '🤲',
      '🤝', '🙏', '✍️', '💪', '❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍',
      '🤎', '💔', '❤️‍🔥', '💕', '💞', '💓', '💗', '💖', '💘', '💝', '💯', '💢',
    ],
  },
  {
    id: 'fun',
    label: 'Celebration',
    icon: Sparkles,
    emojis: [
      '🔥', '✨', '🌟', '💫', '💥', '🎉', '🎊', '🎈', '🎁', '🏆', '🥇', '🎯',
      '🚀', '⚡', '🌈', '☀️', '🌙', '⭐', '🌸', '🌺', '🌹', '🍀', '🦋', '🐶',
      '🐱', '🦊', '🐼', '🐨', '🦁', '🐸', '🐙', '🦄',
    ],
  },
  {
    id: 'food',
    label: 'Food & Drink',
    icon: Coffee,
    emojis: [
      '☕', '🍵', '🧋', '🥤', '🍺', '🍷', '🥂', '🍾', '🍕', '🍔', '🍟', '🌮',
      '🌯', '🍣', '🍜', '🍝', '🍰', '🧁', '🍩', '🍪', '🍫', '🍿', '🍎', '🍓',
      '🥑', '🍉', '🍋', '🥐',
    ],
  },
  {
    id: 'symbols',
    label: 'Objects',
    icon: Flame,
    emojis: [
      '💬', '💭', '📱', '💻', '⌚', '📷', '🎥', '🎧', '🎤', '🎵', '🎶', '📚',
      '📝', '📌', '📍', '🔒', '🔑', '💡', '🔔', '✅', '❌', '⚠️', '❓', '❗',
    ],
  },
];

export const EmojiPicker: React.FC<EmojiPickerProps> = ({ onSelect }) => {
  const [activeCat, setActiveCat] = useState(CATEGORIES[0].id);
  const [search, setSearch] = useState('');

  const displayedEmojis = useMemo(() => {
    if (search.trim()) {
      // Show all emojis when searching (since emojis don't have text keywords here, filter by category name or show all)
      const q = search.toLowerCase();
      const matched = CATEGORIES.filter((c) => c.label.toLowerCase().includes(q)).flatMap(
        (c) => c.emojis
      );
      return matched.length ? matched : CATEGORIES.flatMap((c) => c.emojis);
    }
    return CATEGORIES.find((c) => c.id === activeCat)?.emojis || [];
  }, [activeCat, search]);

  return (
    <div className="w-[300px] sm:w-[340px] bg-[var(--wa-bg-dropdown)] border border-[var(--wa-border)] rounded-2xl shadow-2xl overflow-hidden animate-wa-pop">
      {/* Category Tabs */}
      <div className="flex items-center border-b border-[var(--wa-border)] px-2 pt-2">
        {CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const active = activeCat === cat.id && !search;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setActiveCat(cat.id);
                setSearch('');
              }}
              title={cat.label}
              className={`flex-1 py-2 flex items-center justify-center border-b-2 transition-colors cursor-pointer ${
                active
                  ? 'border-[#4f46e5] text-[#4f46e5]'
                  : 'border-transparent text-[var(--wa-text-secondary)] hover:text-[var(--wa-text-primary)]'
              }`}
            >
              <Icon className="w-4 h-4" />
            </button>
          );
        })}
      </div>

      {/* Search */}
      <div className="p-2">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[var(--wa-text-secondary)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by category..."
            className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[var(--wa-bg-search)] text-xs text-[var(--wa-text-primary)] placeholder:text-[var(--wa-text-muted)] outline-none"
          />
        </div>
      </div>

      {/* Grid */}
      <div className="h-56 overflow-y-auto wa-scrollbar px-2.5 pb-3 grid grid-cols-8 gap-1">
        {displayedEmojis.map((emoji, idx) => (
          <button
            key={`${emoji}-${idx}`}
            type="button"
            onClick={() => onSelect(emoji)}
            className="h-9 w-9 flex items-center justify-center text-xl rounded-lg hover:bg-[var(--wa-bg-hover)] active:scale-90 transition-transform cursor-pointer"
          >
            {emoji}
          </button>
        ))}
      </div>
    </div>
  );
};
