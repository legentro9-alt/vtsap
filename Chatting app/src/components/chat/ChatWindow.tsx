import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  BellOff,
  Check,
  Copy,
  FileText,
  Image as ImageIcon,
  Info,
  Mic,
  MoreVertical,
  Paperclip,
  Pause,
  Pin,
  Play,
  Reply,
  Search,
  Send,
  Smile,
  Star,
  Trash2,
  X,
  Lock,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useChat } from '../../context/ChatContext';
import { useTheme } from '../../context/ThemeContext';
import {
  Avatar,
  BubbleTailIn,
  BubbleTailOut,
  MessageTickIcon,
  KairoDoodleOverlay,
  KairoLogo,
} from '../icons/KairoIcons';
import { EmojiPicker } from './EmojiPicker';
import {
  compressImageToBase64,
  formatAudioDuration,
  formatDateSeparator,
  formatLastSeen,
  formatMessageTime,
} from '../../utils/formatters';
import type { Message, ReplyPreview } from '../../types/chat';

interface ChatWindowProps {
  onOpenInfo: () => void;
}

const QUICK_REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🙏'];

export const ChatWindow: React.FC<ChatWindowProps> = ({ onOpenInfo }) => {
  const { userProfile } = useAuth();
  const {
    activeChat,
    activeChatId,
    setActiveChatId,
    messages,
    users,
    sendMessage,
    setTyping,
    toggleReaction,
    deleteMessage,
    toggleStarMessage,
    togglePinChat,
    toggleMuteChat,
    clearChatMessages,
    getOtherParticipant,
    isOtherUserTyping,
  } = useChat();
  const { settings, chatBgColor } = useTheme();

  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState<ReplyPreview | null>(null);
  const [showEmoji, setShowEmoji] = useState(false);
  const [showAttach, setShowAttach] = useState(false);
  const [showHeaderMenu, setShowHeaderMenu] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeReactionMsgId, setActiveReactionMsgId] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [showScrollBottom, setShowScrollBottom] = useState(false);

  // Voice recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Audio playback state
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const otherUser = activeChat ? getOtherParticipant(activeChat) : undefined;
  const typing = activeChat ? isOtherUserTyping(activeChat) : false;

  // Scroll to bottom when switching chats or receiving new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeChatId, messages.length, typing]);

  // Reset UI states when switching chats
  useEffect(() => {
    setText('');
    setReplyTo(null);
    setShowEmoji(false);
    setShowAttach(false);
    setShowHeaderMenu(false);
    setSearchOpen(false);
    setSearchTerm('');
    setActiveReactionMsgId(null);
  }, [activeChatId]);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollBottom(distanceFromBottom > 240);
  };

  const handleTextChange = (val: string) => {
    setText(val);
    if (activeChatId) {
      setTyping(activeChatId, val.trim().length > 0);
    }
    // Auto-resize textarea
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
    }
  };

  const handleSend = async () => {
    const trimmed = text.trim();
    if (!trimmed || !activeChatId) return;

    const currentReply = replyTo;
    setText('');
    setReplyTo(null);
    setShowEmoji(false);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }

    await sendMessage({
      text: trimmed,
      type: 'text',
      replyTo: currentReply || undefined,
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && settings.enterIsSend) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setShowAttach(false);
    try {
      const compressed = await compressImageToBase64(file, 900, 0.78);
      await sendMessage({
        text: '',
        type: 'image',
        mediaUrl: compressed,
        replyTo: replyTo || undefined,
      });
      setReplyTo(null);
    } catch (err) {
      console.error('Image send error:', err);
    }
    e.target.value = '';
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setShowAttach(false);
    const sizeKb = file.size < 1024 * 1024
      ? `${Math.max(1, Math.round(file.size / 1024))} KB`
      : `${(file.size / (1024 * 1024)).toFixed(1)} MB`;

    await sendMessage({
      text: file.name,
      type: 'file',
      fileName: file.name,
      fileSize: sizeKb,
      replyTo: replyTo || undefined,
    });
    setReplyTo(null);
    e.target.value = '';
  };

  // Voice Recording
  const startRecording = async () => {
    setIsRecording(true);
    setRecordSeconds(0);
    audioChunksRef.current = [];

    recordTimerRef.current = setInterval(() => {
      setRecordSeconds((s) => s + 1);
    }, 1000);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };
      recorder.start();
    } catch {
      // Fallback: allow simulated voice note if mic permission isn't granted
      mediaRecorderRef.current = null;
    }
  };

  const stopRecording = (send: boolean) => {
    if (recordTimerRef.current) clearInterval(recordTimerRef.current);
    const duration = Math.max(1, recordSeconds);
    setIsRecording(false);
    setRecordSeconds(0);

    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.onstop = () => {
        recorder.stream.getTracks().forEach((t) => t.stop());
        if (!send) return;
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = () => {
          sendMessage({
            text: 'Voice message',
            type: 'audio',
            mediaUrl: reader.result as string,
            audioDuration: duration,
          });
        };
        reader.readAsDataURL(blob);
      };
      recorder.stop();
    } else if (send) {
      sendMessage({
        text: 'Voice message',
        type: 'audio',
        audioDuration: duration,
      });
    }
  };

  const togglePlayAudio = (msg: Message) => {
    if (playingAudioId === msg.id) {
      audioElRef.current?.pause();
      setPlayingAudioId(null);
      return;
    }

    if (audioElRef.current) {
      audioElRef.current.pause();
    }

    if (msg.mediaUrl) {
      const audio = new Audio(msg.mediaUrl);
      audioElRef.current = audio;
      audio.onended = () => setPlayingAudioId(null);
      audio.play().catch(() => setPlayingAudioId(null));
      setPlayingAudioId(msg.id);
    } else {
      // Simulated playback timer for demo voice notes without mic
      setPlayingAudioId(msg.id);
      setTimeout(() => {
        setPlayingAudioId((curr) => (curr === msg.id ? null : curr));
      }, (msg.audioDuration || 2) * 1000);
    }
  };

  const filteredMessages = useMemo(() => {
    if (!searchTerm.trim()) return messages;
    const q = searchTerm.toLowerCase();
    return messages.filter((m) => m.text.toLowerCase().includes(q));
  }, [messages, searchTerm]);

  const fontSizeClass =
    settings.fontSize === 'small'
      ? 'text-[12.5px]'
      : settings.fontSize === 'large'
      ? 'text-[14.5px]'
      : 'text-[13.5px]';

  // Empty state when no chat selected (Desktop / Tablet)
  if (!activeChat || !userProfile) {
    return (
      <div className="hidden md:flex flex-col items-center justify-center h-full w-full bg-[var(--wa-bg-panel-header)] border-b-[6px] border-[#4f46e5] px-8 text-center select-none">
        <div className="max-w-md space-y-5 animate-wa-pop">
          <div className="w-20 h-20 mx-auto rounded-3xl bg-[#4f46e5]/10 flex items-center justify-center">
            <KairoLogo className="w-12 h-12" />
          </div>
          <h2 className="text-3xl font-light text-[var(--wa-text-primary)]">Kairo</h2>
          <p className="text-sm text-[var(--wa-text-secondary)] leading-relaxed">
            Send and receive messages in real time across desktop, tablet, and mobile. Select a
            conversation on the left or start a new chat.
          </p>
          <div className="pt-4 flex items-center justify-center gap-1.5 text-xs text-[var(--wa-text-muted)]">
            <Lock className="w-3.5 h-3.5" />
            <span>End-to-end encrypted</span>
          </div>
        </div>
      </div>
    );
  }

  const chatTitle = activeChat.isGroup
    ? activeChat.groupName || 'Group Chat'
    : otherUser?.displayName || 'User';
  const chatAvatar = activeChat.isGroup ? activeChat.groupAvatar : otherUser?.photoURL;
  const isPinned = activeChat.pinnedBy?.includes(userProfile.uid);
  const isMuted = activeChat.mutedBy?.includes(userProfile.uid);

  const getSenderName = (senderId: string) => {
    if (senderId === userProfile.uid) return 'You';
    return users.find((u) => u.uid === senderId)?.displayName || 'User';
  };

  return (
    <div
      className="relative flex flex-col h-full w-full overflow-hidden"
      style={{ backgroundColor: chatBgColor }}
      onClick={() => {
        if (showHeaderMenu) setShowHeaderMenu(false);
        if (activeReactionMsgId) setActiveReactionMsgId(null);
      }}
    >
      <KairoDoodleOverlay visible={settings.showDoodle} />

      {/* Chat Header */}
      <header className="relative z-20 h-[52px] px-2 sm:px-3.5 bg-[var(--wa-bg-panel-header)] border-b border-[var(--wa-border)] flex items-center justify-between shrink-0 pt-safe">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
          <button
            type="button"
            onClick={() => setActiveChatId(null)}
            className="md:hidden p-1.5 rounded-full text-[var(--wa-text-secondary)] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            aria-label="Back to chats"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onOpenInfo}
            className="flex items-center gap-3 min-w-0 text-left cursor-pointer group"
          >
            <Avatar
              src={chatAvatar}
              name={chatTitle}
              size="sm"
              isOnline={!activeChat.isGroup && Boolean(otherUser?.isOnline)}
              colorSeed={otherUser?.uid || activeChat.id}
            />
            <div className="min-w-0">
              <h2 className="text-[14px] font-semibold text-[var(--wa-text-primary)] truncate group-hover:underline">
                {chatTitle}
              </h2>
              <p className="text-[11px] truncate">
                {typing ? (
                  <span className="text-[#4f46e5] font-medium flex items-center gap-1">
                    <span>typing</span>
                    <span className="inline-flex items-center gap-0.5">
                      <span className="w-1 h-1 rounded-full bg-[#4f46e5] wa-typing-dot" />
                      <span className="w-1 h-1 rounded-full bg-[#4f46e5] wa-typing-dot" />
                      <span className="w-1 h-1 rounded-full bg-[#4f46e5] wa-typing-dot" />
                    </span>
                  </span>
                ) : activeChat.isGroup ? (
                  <span className="text-[var(--wa-text-secondary)]">
                    {activeChat.participants.length} participants
                  </span>
                ) : otherUser?.isOnline ? (
                  <span className="text-[#4f46e5] font-medium">online</span>
                ) : (
                  <span className="text-[var(--wa-text-secondary)]">
                    {formatLastSeen(otherUser?.lastSeen)}
                  </span>
                )}
              </p>
            </div>
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            title="Search messages"
            className={`p-2 rounded-full transition-colors cursor-pointer ${
              searchOpen
                ? 'bg-[#4f46e5]/15 text-[#4f46e5]'
                : 'text-[var(--wa-text-secondary)] hover:bg-black/5 dark:hover:bg-white/10'
            }`}
          >
            <Search className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onOpenInfo}
            title="Contact info"
            className="hidden sm:flex p-2 rounded-full text-[var(--wa-text-secondary)] hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <Info className="w-5 h-5" />
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowHeaderMenu((v) => !v);
              }}
              title="More options"
              className="p-2 rounded-full text-[var(--wa-text-secondary)] hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              <MoreVertical className="w-5 h-5" />
            </button>

            {showHeaderMenu && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute right-0 top-11 z-40 w-48 py-1.5 rounded-xl bg-[var(--wa-bg-dropdown)] border border-[var(--wa-border)] shadow-xl animate-wa-pop"
              >
                <button
                  type="button"
                  onClick={() => {
                    setShowHeaderMenu(false);
                    onOpenInfo();
                  }}
                  className="w-full px-4 py-2.5 text-left text-sm text-[var(--wa-text-primary)] hover:bg-[var(--wa-bg-hover)] flex items-center gap-2.5 cursor-pointer"
                >
                  <Info className="w-4 h-4 text-[var(--wa-text-secondary)]" />
                  Contact info
                </button>
                <button
                  type="button"
                  onClick={() => {
                    togglePinChat(activeChat.id);
                    setShowHeaderMenu(false);
                  }}
                  className="w-full px-4 py-2.5 text-left text-sm text-[var(--wa-text-primary)] hover:bg-[var(--wa-bg-hover)] flex items-center gap-2.5 cursor-pointer"
                >
                  <Pin className="w-4 h-4 text-[var(--wa-text-secondary)]" />
                  {isPinned ? 'Unpin chat' : 'Pin chat'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    toggleMuteChat(activeChat.id);
                    setShowHeaderMenu(false);
                  }}
                  className="w-full px-4 py-2.5 text-left text-sm text-[var(--wa-text-primary)] hover:bg-[var(--wa-bg-hover)] flex items-center gap-2.5 cursor-pointer"
                >
                  <BellOff className="w-4 h-4 text-[var(--wa-text-secondary)]" />
                  {isMuted ? 'Unmute' : 'Mute notifications'}
                </button>
                <div className="my-1 border-t border-[var(--wa-border)]" />
                <button
                  type="button"
                  onClick={() => {
                    clearChatMessages(activeChat.id);
                    setShowHeaderMenu(false);
                  }}
                  className="w-full px-4 py-2.5 text-left text-sm text-red-500 hover:bg-[var(--wa-bg-hover)] flex items-center gap-2.5 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  Clear chat
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* In-chat Search Bar */}
      {searchOpen && (
        <div className="relative z-20 px-4 py-2 bg-[var(--wa-bg-panel)] border-b border-[var(--wa-border)] flex items-center gap-2 animate-wa-slide-up">
          <Search className="w-4 h-4 text-[var(--wa-text-secondary)] shrink-0" />
          <input
            type="text"
            autoFocus
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search messages in this chat..."
            className="flex-1 bg-transparent text-sm text-[var(--wa-text-primary)] placeholder:text-[var(--wa-text-muted)] outline-none"
          />
          {searchTerm && (
            <span className="text-xs text-[var(--wa-text-secondary)]">
              {filteredMessages.length} found
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              setSearchOpen(false);
              setSearchTerm('');
            }}
            className="p-1 rounded-full hover:bg-[var(--wa-bg-hover)] text-[var(--wa-text-secondary)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Messages Stream */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="relative z-10 flex-1 overflow-y-auto wa-scrollbar px-3 sm:px-6 lg:px-12 py-4 space-y-1"
      >
        {filteredMessages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full">
            <div className="px-4 py-2 rounded-xl bg-[var(--wa-bg-date-pill)] shadow-sm text-xs text-[var(--wa-text-secondary)] text-center max-w-xs">
              <Lock className="w-3.5 h-3.5 inline mr-1 -mt-0.5 text-[#4f46e5]" />
              Messages are end-to-end synced with Firebase. Say hello to {chatTitle}!
            </div>
          </div>
        ) : (
          filteredMessages.map((msg, index) => {
            const isMine = msg.senderId === userProfile.uid;
            const prevMsg = filteredMessages[index - 1];
            const isFirstInGroup =
              !prevMsg ||
              prevMsg.senderId !== msg.senderId ||
              msg.createdAt - prevMsg.createdAt > 5 * 60 * 1000;

            const showDatePill =
              !prevMsg ||
              new Date(prevMsg.createdAt).toDateString() !== new Date(msg.createdAt).toDateString();

            const isStarred = msg.starredBy?.includes(userProfile.uid);
            const reactionEntries = Object.entries(msg.reactions || {}).filter(
              ([, uids]) => uids.length > 0
            );

            return (
              <React.Fragment key={msg.id}>
                {showDatePill && (
                  <div className="flex justify-center my-3">
                    <span className="px-3 py-1 rounded-lg bg-[var(--wa-bg-date-pill)] text-[11px] font-medium text-[var(--wa-text-secondary)] shadow-sm uppercase tracking-wide">
                      {formatDateSeparator(msg.createdAt)}
                    </span>
                  </div>
                )}

                <div
                  className={`group flex flex-col ${isMine ? 'items-end' : 'items-start'} ${
                    isFirstInGroup ? 'mt-2.5' : 'mt-0.5'
                  } ${reactionEntries.length > 0 ? 'mb-3' : ''}`}
                >
                  <div
                    className={`relative max-w-[85%] sm:max-w-[72%] lg:max-w-[62%] rounded-lg px-2.5 pt-1.5 pb-1.5 shadow-[var(--wa-bubble-shadow)] ${
                      isMine
                        ? 'bg-[var(--wa-bg-outgoing)] animate-wa-msg-out'
                        : 'bg-[var(--wa-bg-incoming)] animate-wa-msg-in'
                    } ${
                      isFirstInGroup
                        ? isMine
                          ? 'rounded-tr-none'
                          : 'rounded-tl-none'
                        : ''
                    }`}
                  >
                    {isFirstInGroup && (isMine ? <BubbleTailOut /> : <BubbleTailIn />)}

                    {/* Group sender name */}
                    {activeChat.isGroup && !isMine && isFirstInGroup && (
                      <div className="text-xs font-semibold text-[#4f46e5] mb-0.5">
                        {getSenderName(msg.senderId)}
                      </div>
                    )}

                    {/* Reply quote */}
                    {msg.replyTo && !msg.deletedForEveryone && (
                      <div className="mb-1.5 pl-2.5 pr-3 py-1.5 rounded-md bg-black/5 dark:bg-black/25 border-l-4 border-[#4f46e5] text-xs">
                        <div className="font-semibold text-[#4f46e5] truncate">
                          {msg.replyTo.senderName}
                        </div>
                        <div className="text-[var(--wa-text-secondary)] truncate">
                          {msg.replyTo.type === 'image'
                            ? '📷 Photo'
                            : msg.replyTo.type === 'audio'
                            ? '🎤 Voice message'
                            : msg.replyTo.text}
                        </div>
                      </div>
                    )}

                    {/* Message Content */}
                    {msg.deletedForEveryone ? (
                      <p className="text-[13.5px] italic text-[var(--wa-text-secondary)] pr-14">
                        🚫 This message was deleted
                      </p>
                    ) : msg.type === 'image' && msg.mediaUrl ? (
                      <div className="mb-1">
                        <img
                          src={msg.mediaUrl}
                          alt="Attachment"
                          onClick={() => setLightboxImage(msg.mediaUrl!)}
                          className="max-h-72 rounded-md object-cover cursor-pointer hover:opacity-95 transition-opacity"
                        />
                      </div>
                    ) : msg.type === 'audio' ? (
                      <div className="flex items-center gap-3 py-1 pr-2 min-w-[210px] sm:min-w-[240px]">
                        <button
                          type="button"
                          onClick={() => togglePlayAudio(msg)}
                          className="w-9 h-9 rounded-full bg-[#4f46e5] text-white flex items-center justify-center shrink-0 hover:bg-[#4338ca] transition-colors cursor-pointer"
                        >
                          {playingAudioId === msg.id ? (
                            <Pause className="w-4 h-4" />
                          ) : (
                            <Play className="w-4 h-4 ml-0.5" />
                          )}
                        </button>
                        <div className="flex-1 flex flex-col gap-1">
                          <div className="flex items-center gap-[2px] h-5">
                            {[40, 75, 55, 90, 65, 100, 50, 80, 70, 45, 85, 60, 95, 50, 70, 40].map(
                              (h, i) => (
                                <span
                                  key={i}
                                  className={`flex-1 rounded-full transition-colors ${
                                    playingAudioId === msg.id
                                      ? 'bg-[#4f46e5]'
                                      : 'bg-[var(--wa-text-muted)]/50'
                                  }`}
                                  style={{
                                    height: `${h}%`,
                                    animation:
                                      playingAudioId === msg.id
                                        ? `wa-wave 0.7s ease-in-out ${i * 0.05}s infinite`
                                        : 'none',
                                  }}
                                />
                              )
                            )}
                          </div>
                          <span className="text-[11px] text-[var(--wa-text-secondary)]">
                            {formatAudioDuration(msg.audioDuration || 0)}
                          </span>
                        </div>
                      </div>
                    ) : msg.type === 'file' ? (
                      <div className="flex items-center gap-3 p-2.5 rounded-lg bg-black/5 dark:bg-black/20 min-w-[200px] mb-1">
                        <div className="w-10 h-10 rounded-lg bg-[#4f46e5]/15 text-[#4f46e5] flex items-center justify-center shrink-0">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium text-[var(--wa-text-primary)] truncate">
                            {msg.fileName || msg.text}
                          </p>
                          <p className="text-[11px] text-[var(--wa-text-secondary)]">
                            {msg.fileSize || 'Document'}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <p
                        className={`${fontSizeClass} text-[var(--wa-text-primary)] whitespace-pre-wrap break-words leading-[1.38] pr-14`}
                      >
                        {msg.text}
                      </p>
                    )}

                    {/* Timestamp & Ticks */}
                    <div className="flex items-center justify-end gap-1 -mt-3.5 ml-auto pl-12 select-none">
                      {isStarred && <Star className="w-3 h-3 fill-[#f59e0b] text-[#f59e0b]" />}
                      <span className="text-[10.5px] text-[var(--wa-text-secondary)]">
                        {formatMessageTime(msg.createdAt)}
                      </span>
                      {isMine && !msg.deletedForEveryone && (
                        <MessageTickIcon status={msg.status} />
                      )}
                    </div>

                    {/* Reactions pill */}
                    {reactionEntries.length > 0 && (
                      <div
                        className={`absolute -bottom-3.5 ${
                          isMine ? 'right-2' : 'left-2'
                        } flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[var(--wa-bg-panel)] border border-[var(--wa-border)] shadow-sm text-xs animate-wa-pop`}
                      >
                        {reactionEntries.map(([emoji, uids]) => (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => toggleReaction(msg.id, emoji)}
                            className="flex items-center gap-0.5 hover:scale-110 transition-transform cursor-pointer"
                          >
                            <span>{emoji}</span>
                            {uids.length > 1 && (
                              <span className="text-[10px] text-[var(--wa-text-secondary)] font-medium">
                                {uids.length}
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Hover quick actions */}
                    {!msg.deletedForEveryone && (
                      <div
                        className={`opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity absolute top-1 ${
                          isMine ? '-left-24' : '-right-24'
                        } flex items-center gap-0.5 bg-[var(--wa-bg-dropdown)] border border-[var(--wa-border)] rounded-full px-1.5 py-0.5 shadow-md z-20`}
                      >
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveReactionMsgId(
                              activeReactionMsgId === msg.id ? null : msg.id
                            );
                          }}
                          title="React"
                          className="p-1 rounded-full hover:bg-[var(--wa-bg-hover)] text-[var(--wa-text-secondary)] cursor-pointer"
                        >
                          <Smile className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setReplyTo({
                              id: msg.id,
                              senderId: msg.senderId,
                              senderName: getSenderName(msg.senderId),
                              text: msg.text,
                              type: msg.type,
                            });
                            textareaRef.current?.focus();
                          }}
                          title="Reply"
                          className="p-1 rounded-full hover:bg-[var(--wa-bg-hover)] text-[var(--wa-text-secondary)] cursor-pointer"
                        >
                          <Reply className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleStarMessage(msg.id)}
                          title={isStarred ? 'Unstar' : 'Star'}
                          className="p-1 rounded-full hover:bg-[var(--wa-bg-hover)] text-[var(--wa-text-secondary)] cursor-pointer"
                        >
                          <Star
                            className={`w-3.5 h-3.5 ${
                              isStarred ? 'fill-[#f59e0b] text-[#f59e0b]' : ''
                            }`}
                          />
                        </button>
                        {msg.text && (
                          <button
                            type="button"
                            onClick={() => navigator.clipboard?.writeText(msg.text)}
                            title="Copy"
                            className="p-1 rounded-full hover:bg-[var(--wa-bg-hover)] text-[var(--wa-text-secondary)] cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {isMine && (
                          <button
                            type="button"
                            onClick={() => deleteMessage(msg.id, true)}
                            title="Delete"
                            className="p-1 rounded-full hover:bg-[var(--wa-bg-hover)] text-red-500 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    )}

                    {/* Reaction Picker Popover */}
                    {activeReactionMsgId === msg.id && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className={`absolute -top-11 ${
                          isMine ? 'right-0' : 'left-0'
                        } z-30 flex items-center gap-1 px-2 py-1 rounded-full bg-[var(--wa-bg-dropdown)] border border-[var(--wa-border)] shadow-xl animate-wa-pop`}
                      >
                        {QUICK_REACTIONS.map((emoji) => (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => {
                              toggleReaction(msg.id, emoji);
                              setActiveReactionMsgId(null);
                            }}
                            className="text-lg hover:scale-125 active:scale-95 transition-transform px-0.5 cursor-pointer"
                          >
                            {emoji}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </React.Fragment>
            );
          })
        )}

        {/* Animated Kairo Incoming Typing Bubble */}
        {typing && (
          <div className="flex items-start mt-2 animate-wa-msg-in">
            <div className="relative rounded-lg rounded-tl-none px-4 py-3 bg-[var(--wa-bg-incoming)] shadow-[var(--wa-bubble-shadow)]">
              <BubbleTailIn />
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[var(--wa-text-secondary)] wa-typing-dot" />
                <span className="w-2 h-2 rounded-full bg-[var(--wa-text-secondary)] wa-typing-dot" />
                <span className="w-2 h-2 rounded-full bg-[var(--wa-text-secondary)] wa-typing-dot" />
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Scroll to Bottom FAB */}
      {showScrollBottom && (
        <button
          type="button"
          onClick={() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })}
          className="absolute right-5 bottom-20 z-20 w-10 h-10 rounded-full bg-[var(--wa-bg-panel)] border border-[var(--wa-border)] shadow-lg flex items-center justify-center text-[var(--wa-text-secondary)] hover:text-[var(--wa-text-primary)] animate-wa-pop cursor-pointer"
          aria-label="Scroll to bottom"
        >
          <ArrowDown className="w-5 h-5" />
        </button>
      )}

      {/* Reply Preview Banner */}
      {replyTo && (
        <div className="relative z-20 px-4 py-2 bg-[var(--wa-bg-input-bar)] border-t border-[var(--wa-border)] flex items-center justify-between gap-3 animate-wa-slide-up">
          <div className="flex-1 min-w-0 pl-3 py-1 rounded-lg bg-[var(--wa-bg-panel)] border-l-4 border-[#4f46e5]">
            <p className="text-xs font-semibold text-[#4f46e5] truncate">{replyTo.senderName}</p>
            <p className="text-xs text-[var(--wa-text-secondary)] truncate">
              {replyTo.type === 'image'
                ? '📷 Photo'
                : replyTo.type === 'audio'
                ? '🎤 Voice message'
                : replyTo.text}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setReplyTo(null)}
            className="p-1.5 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-[var(--wa-text-secondary)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Bottom Input Bar */}
      <footer className="relative z-20 px-2 sm:px-4 py-2.5 bg-[var(--wa-bg-input-bar)] flex items-end gap-1.5 sm:gap-2 shrink-0 pb-safe">
        {/* Emoji Picker Popover */}
        {showEmoji && (
          <div className="absolute bottom-16 left-2 sm:left-4 z-40">
            <EmojiPicker
              onSelect={(emoji) => {
                handleTextChange(text + emoji);
                textareaRef.current?.focus();
              }}
            />
          </div>
        )}

        {/* Attachment Menu Popover */}
        {showAttach && (
          <div className="absolute bottom-16 left-12 z-40 flex flex-col gap-2 p-2 rounded-2xl bg-[var(--wa-bg-dropdown)] border border-[var(--wa-border)] shadow-2xl animate-wa-pop">
            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl hover:bg-[var(--wa-bg-hover)] text-sm text-[var(--wa-text-primary)] cursor-pointer"
            >
              <span className="w-8 h-8 rounded-full bg-purple-500 text-white flex items-center justify-center">
                <ImageIcon className="w-4 h-4" />
              </span>
              Photos &amp; Images
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl hover:bg-[var(--wa-bg-hover)] text-sm text-[var(--wa-text-primary)] cursor-pointer"
            >
              <span className="w-8 h-8 rounded-full bg-blue-500 text-white flex items-center justify-center">
                <FileText className="w-4 h-4" />
              </span>
              Document
            </button>
          </div>
        )}

        <input
          ref={imageInputRef}
          type="file"
          accept="image/*"
          onChange={handleImageUpload}
          className="hidden"
        />
        <input ref={fileInputRef} type="file" onChange={handleFileUpload} className="hidden" />

        {isRecording ? (
          /* Voice Recording UI */
          <div className="flex-1 flex items-center justify-between gap-3 px-4 py-2 rounded-2xl bg-[var(--wa-bg-input)] animate-wa-pop">
            <div className="flex items-center gap-3">
              <span className="relative flex h-3 w-3">
                <span className="wa-pulse-ring absolute inline-flex h-full w-full rounded-full bg-red-500" />
                <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500" />
              </span>
              <span className="text-sm font-mono font-medium text-[var(--wa-text-primary)]">
                {formatAudioDuration(recordSeconds)}
              </span>
              <span className="text-xs text-[var(--wa-text-secondary)] hidden sm:inline">
                Recording voice message...
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => stopRecording(false)}
                className="px-3 py-1.5 rounded-full text-xs font-medium text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => stopRecording(true)}
                className="w-9 h-9 rounded-full bg-[#4f46e5] hover:bg-[#4338ca] text-white flex items-center justify-center shadow-sm transition-transform active:scale-95 cursor-pointer"
                title="Send voice message"
              >
                <Check className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={() => {
                setShowEmoji((v) => !v);
                setShowAttach(false);
              }}
              className={`p-2.5 rounded-full transition-colors shrink-0 cursor-pointer ${
                showEmoji
                  ? 'text-[#4f46e5] bg-[#4f46e5]/10'
                  : 'text-[var(--wa-text-secondary)] hover:bg-black/5 dark:hover:bg-white/10'
              }`}
              title="Emoji"
            >
              <Smile className="w-6 h-6" />
            </button>

            <button
              type="button"
              onClick={() => {
                setShowAttach((v) => !v);
                setShowEmoji(false);
              }}
              className={`p-2.5 rounded-full transition-colors shrink-0 cursor-pointer ${
                showAttach
                  ? 'text-[#4f46e5] bg-[#4f46e5]/10 rotate-45'
                  : 'text-[var(--wa-text-secondary)] hover:bg-black/5 dark:hover:bg-white/10'
              }`}
              title="Attach"
            >
              <Paperclip className="w-5 h-5" />
            </button>

            <div className="flex-1 bg-[var(--wa-bg-input)] rounded-2xl px-4 py-2 flex items-center shadow-xs">
              <textarea
                ref={textareaRef}
                rows={1}
                value={text}
                onChange={(e) => handleTextChange(e.target.value)}
                onKeyDown={handleKeyDown}
                onFocus={() => {
                  setShowEmoji(false);
                  setShowAttach(false);
                }}
                placeholder="Type a message"
                className="w-full max-h-[120px] bg-transparent text-[14.5px] text-[var(--wa-text-primary)] placeholder:text-[var(--wa-text-secondary)] outline-none resize-none leading-5"
              />
            </div>

            {text.trim().length > 0 ? (
              <button
                type="button"
                onClick={handleSend}
                className="w-11 h-11 rounded-full bg-[#4f46e5] hover:bg-[#4338ca] text-white flex items-center justify-center shrink-0 shadow-sm active:scale-90 transition-all animate-wa-pop cursor-pointer"
                title="Send"
              >
                <Send className="w-5 h-5 ml-0.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={startRecording}
                className="w-11 h-11 rounded-full text-[var(--wa-text-secondary)] hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                title="Record voice message"
              >
                <Mic className="w-6 h-6" />
              </button>
            )}
          </>
        )}
      </footer>

      {/* Image Lightbox */}
      {lightboxImage && (
        <div
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4 animate-wa-pop"
        >
          <button
            type="button"
            onClick={() => setLightboxImage(null)}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/10 text-white hover:bg-white/20 cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={lightboxImage}
            alt="Preview"
            className="max-w-full max-h-[88vh] rounded-lg object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  );
};
