import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { Chat, Message, MessageType, ReplyPreview, UserProfile } from '../types/chat';
import { useAuth } from './AuthContext';
import { useTheme } from './ThemeContext';
import { getDeterministicChatId } from '../utils/formatters';
import { playReceiveSound, playSendSound } from '../utils/sound';

interface SendMessagePayload {
  text: string;
  type?: MessageType;
  mediaUrl?: string;
  fileName?: string;
  fileSize?: string;
  audioDuration?: number;
  replyTo?: ReplyPreview;
}

interface ChatContextValue {
  users: UserProfile[];
  chats: Chat[];
  activeChatId: string | null;
  activeChat: Chat | null;
  messages: Message[];
  loadingChats: boolean;
  setActiveChatId: (chatId: string | null) => void;
  sendMessage: (payload: SendMessagePayload) => Promise<void>;
  setTyping: (chatId: string, isTyping: boolean) => void;
  toggleReaction: (messageId: string, emoji: string) => Promise<void>;
  deleteMessage: (messageId: string, forEveryone?: boolean) => Promise<void>;
  toggleStarMessage: (messageId: string) => Promise<void>;
  createOrOpenDirectChat: (otherUser: UserProfile) => Promise<string>;
  findUserByEmail: (email: string) => Promise<UserProfile | null>;
  createGroupChat: (groupName: string, participantUids: string[]) => Promise<string>;
  togglePinChat: (chatId: string) => Promise<void>;
  toggleMuteChat: (chatId: string) => Promise<void>;
  toggleArchiveChat: (chatId: string) => Promise<void>;
  clearChatMessages: (chatId: string) => Promise<void>;
  getOtherParticipant: (chat: Chat) => UserProfile | undefined;
  isOtherUserTyping: (chat: Chat) => boolean;
}

const ChatContext = createContext<ChatContextValue | null>(null);

export const ChatProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { userProfile, setFirestoreError } = useAuth();
  const { settings } = useTheme();

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [messagesMap, setMessagesMap] = useState<Record<string, Message[]>>({});
  const [loadingChats, setLoadingChats] = useState(false);

  const lastTypingSentRef = useRef<number>(0);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevMsgCountRef = useRef<number>(0);

  useEffect(() => {
    if (!userProfile) {
      setUsers([]);
      setChats([]);
      setMessagesMap({});
      setActiveChatId(null);
      return;
    }

    setLoadingChats(true);

    const unsubUsers = onSnapshot(
      collection(db, 'users'),
      (snap) => {
        const list: UserProfile[] = [];
        snap.forEach((d) => {
          const data = d.data() as UserProfile;
          if (data.uid !== userProfile.uid) {
            list.push(data);
          }
        });
        setUsers(list);
      },
      (err) => {
        console.warn('Users listener error:', err);
      }
    );

    const chatsQuery = query(
      collection(db, 'chats'),
      where('participants', 'array-contains', userProfile.uid)
    );

    const unsubChats = onSnapshot(
      chatsQuery,
      (snap) => {
        const list: Chat[] = [];
        snap.forEach((d) => {
          list.push({ ...(d.data() as Chat), id: d.id });
        });
        list.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        setChats(list);
        setLoadingChats(false);
        setFirestoreError(null);
      },
      (err) => {
        console.warn('Chats listener error:', err);
        setLoadingChats(false);
        setFirestoreError(
          'Firestore permission denied or not enabled. Check Firestore Database rules in Firebase Console.'
        );
      }
    );

    return () => {
      unsubUsers();
      unsubChats();
    };
  }, [userProfile, setFirestoreError]);

  useEffect(() => {
    if (!userProfile || !activeChatId) return;

    const msgsQuery = query(
      collection(db, 'chats', activeChatId, 'messages'),
      orderBy('createdAt', 'asc')
    );

    const unsub = onSnapshot(
      msgsQuery,
      (snap) => {
        const list: Message[] = [];
        const unreadIncomingIds: string[] = [];

        snap.forEach((d) => {
          const msg = { ...(d.data() as Message), id: d.id };
          list.push(msg);
          if (msg.senderId !== userProfile.uid && msg.status !== 'read') {
            unreadIncomingIds.push(d.id);
          }
        });

        setMessagesMap((prev) => ({ ...prev, [activeChatId]: list }));

        if (
          prevMsgCountRef.current > 0 &&
          list.length > prevMsgCountRef.current &&
          list[list.length - 1]?.senderId !== userProfile.uid &&
          settings.messageSounds
        ) {
          playReceiveSound();
        }
        prevMsgCountRef.current = list.length;

        if (unreadIncomingIds.length > 0 && settings.readReceipts) {
          const batch = writeBatch(db);
          unreadIncomingIds.forEach((id) => {
            batch.update(doc(db, 'chats', activeChatId, 'messages', id), { status: 'read' });
          });
          batch.update(doc(db, 'chats', activeChatId), {
            [`unreadCount.${userProfile.uid}`]: 0,
          });
          batch.commit().catch(() => {});
        } else {
          updateDoc(doc(db, 'chats', activeChatId), {
            [`unreadCount.${userProfile.uid}`]: 0,
          }).catch(() => {});
        }
      },
      (err) => {
        console.warn('Messages listener error:', err);
      }
    );

    return () => {
      prevMsgCountRef.current = 0;
      unsub();
    };
  }, [activeChatId, userProfile, settings.messageSounds, settings.readReceipts]);

  const activeChat = chats.find((c) => c.id === activeChatId) || null;
  const messages = activeChatId ? messagesMap[activeChatId] || [] : [];

  const getOtherParticipant = useCallback(
    (chat: Chat): UserProfile | undefined => {
      if (!userProfile || chat.isGroup) return undefined;
      const otherId = chat.participants.find((id) => id !== userProfile.uid);
      return users.find((u) => u.uid === otherId);
    },
    [userProfile, users]
  );

  const isOtherUserTyping = useCallback(
    (chat: Chat): boolean => {
      if (!userProfile || !chat.typing) return false;
      const now = Date.now();
      return Object.entries(chat.typing).some(
        ([uid, ts]) => uid !== userProfile.uid && ts > 0 && now - ts < 5000
      );
    },
    [userProfile]
  );

  const setTyping = useCallback(
    (chatId: string, isTyping: boolean) => {
      if (!userProfile) return;

      const now = Date.now();
      if (isTyping && now - lastTypingSentRef.current < 2000) {
        return;
      }
      lastTypingSentRef.current = isTyping ? now : 0;

      updateDoc(doc(db, 'chats', chatId), {
        [`typing.${userProfile.uid}`]: isTyping ? now : 0,
      }).catch(() => {});

      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      if (isTyping) {
        typingTimeoutRef.current = setTimeout(() => {
          updateDoc(doc(db, 'chats', chatId), {
            [`typing.${userProfile.uid}`]: 0,
          }).catch(() => {});
        }, 4000);
      }
    },
    [userProfile]
  );

  const sendMessage = async (payload: SendMessagePayload) => {
    if (!userProfile || !activeChatId || !activeChat) return;
    const now = Date.now();
    const msgType: MessageType = payload.type || 'text';

    if (settings.messageSounds) {
      playSendSound();
    }

    const newMessage: Omit<Message, 'id'> = {
      chatId: activeChatId,
      senderId: userProfile.uid,
      text: payload.text,
      type: msgType,
      ...(payload.mediaUrl ? { mediaUrl: payload.mediaUrl } : {}),
      ...(payload.fileName ? { fileName: payload.fileName } : {}),
      ...(payload.fileSize ? { fileSize: payload.fileSize } : {}),
      ...(payload.audioDuration !== undefined ? { audioDuration: payload.audioDuration } : {}),
      ...(payload.replyTo ? { replyTo: payload.replyTo } : {}),
      status: 'sent',
      createdAt: now,
    };

    setTyping(activeChatId, false);
    const msgRef = await addDoc(collection(db, 'chats', activeChatId, 'messages'), newMessage);

    const nextUnread = { ...(activeChat.unreadCount || {}) };
    activeChat.participants.forEach((uid) => {
      if (uid !== userProfile.uid) {
        nextUnread[uid] = (nextUnread[uid] || 0) + 1;
      }
    });

    const previewText =
      msgType === 'image'
        ? 'Photo'
        : msgType === 'audio'
        ? 'Voice message'
        : msgType === 'file'
        ? payload.fileName || 'Document'
        : payload.text;

    await updateDoc(doc(db, 'chats', activeChatId), {
      lastMessage: {
        text: previewText,
        senderId: userProfile.uid,
        type: msgType,
        createdAt: now,
        status: 'sent',
      },
      unreadCount: nextUnread,
      [`typing.${userProfile.uid}`]: 0,
      updatedAt: now,
    });

    const other = getOtherParticipant(activeChat);
    if (other?.isOnline) {
      updateDoc(msgRef, { status: 'delivered' }).catch(() => {});
    }
  };

  const toggleReaction = async (messageId: string, emoji: string) => {
    if (!userProfile || !activeChatId) return;
    const targetMsg = (messagesMap[activeChatId] || []).find((m) => m.id === messageId);
    if (!targetMsg) return;

    const currentReactions = { ...(targetMsg.reactions || {}) };
    let alreadyHadSame = false;
    Object.keys(currentReactions).forEach((key) => {
      const arr = currentReactions[key] || [];
      if (arr.includes(userProfile.uid)) {
        if (key === emoji) alreadyHadSame = true;
        currentReactions[key] = arr.filter((id) => id !== userProfile.uid);
        if (currentReactions[key].length === 0) delete currentReactions[key];
      }
    });
    if (!alreadyHadSame) {
      currentReactions[emoji] = [...(currentReactions[emoji] || []), userProfile.uid];
    }

    await updateDoc(doc(db, 'chats', activeChatId, 'messages', messageId), {
      reactions: currentReactions,
    });
  };

  const deleteMessage = async (messageId: string, forEveryone = true) => {
    if (!activeChatId) return;
    if (forEveryone) {
      await updateDoc(doc(db, 'chats', activeChatId, 'messages', messageId), {
        deletedForEveryone: true,
        text: 'This message was deleted',
        mediaUrl: '',
      });
    } else {
      await deleteDoc(doc(db, 'chats', activeChatId, 'messages', messageId));
    }
  };

  const toggleStarMessage = async (messageId: string) => {
    if (!userProfile || !activeChatId) return;
    const msg = (messagesMap[activeChatId] || []).find((m) => m.id === messageId);
    if (!msg) return;
    const starredBy = msg.starredBy || [];
    const next = starredBy.includes(userProfile.uid)
      ? starredBy.filter((id) => id !== userProfile.uid)
      : [...starredBy, userProfile.uid];

    await updateDoc(doc(db, 'chats', activeChatId, 'messages', messageId), { starredBy: next });
  };

  const findUserByEmail = async (email: string): Promise<UserProfile | null> => {
    const raw = email.trim();
    const normalized = raw.toLowerCase();
    if (!normalized) return null;

    const cached = users.find((u) => (u.email || '').toLowerCase() === normalized);
    if (cached) return cached;

    const timeout = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Firestore lookup timed out. Check your internet or Firestore setup.')), 4000)
    );

    const lookup = async (): Promise<UserProfile | null> => {
      const qLower = query(collection(db, 'users'), where('email', '==', normalized));
      const snapLower = await getDocs(qLower);
      if (!snapLower.empty) {
        return snapLower.docs[0].data() as UserProfile;
      }
      if (raw !== normalized) {
        const qRaw = query(collection(db, 'users'), where('email', '==', raw));
        const snapRaw = await getDocs(qRaw);
        if (!snapRaw.empty) {
          return snapRaw.docs[0].data() as UserProfile;
        }
      }
      return null;
    };

    return Promise.race([lookup(), timeout]);
  };

  const createOrOpenDirectChat = async (otherUser: UserProfile): Promise<string> => {
    if (!userProfile) return '';
    const existing = chats.find(
      (c) => !c.isGroup && c.participants.includes(otherUser.uid) && c.participants.includes(userProfile.uid)
    );
    if (existing) {
      setActiveChatId(existing.id);
      return existing.id;
    }

    const chatId = getDeterministicChatId(userProfile.uid, otherUser.uid);
    const newChat: Chat = {
      id: chatId,
      participants: [userProfile.uid, otherUser.uid],
      unreadCount: { [userProfile.uid]: 0, [otherUser.uid]: 0 },
      typing: {},
      pinnedBy: [],
      mutedBy: [],
      archivedBy: [],
      updatedAt: Date.now(),
    };

    setUsers((prev) => (prev.some((u) => u.uid === otherUser.uid) ? prev : [...prev, otherUser]));
    setChats((prev) => (prev.some((c) => c.id === chatId) ? prev : [newChat, ...prev]));
    setActiveChatId(chatId);

    setDoc(doc(db, 'chats', chatId), newChat, { merge: true }).catch((err) => {
      console.warn('Could not sync new chat to Firestore:', err);
      setFirestoreError(
        'Could not save chat to Firestore. Check Firestore Database & rules in Firebase Console.'
      );
    });

    return chatId;
  };

  const createGroupChat = async (groupName: string, participantUids: string[]): Promise<string> => {
    if (!userProfile) return '';
    const participants = Array.from(new Set([userProfile.uid, ...participantUids]));
    const unreadCount: Record<string, number> = {};
    participants.forEach((id) => (unreadCount[id] = 0));

    const newChat: Omit<Chat, 'id'> = {
      participants,
      isGroup: true,
      groupName: groupName.trim() || 'New Group',
      groupAdmin: userProfile.uid,
      unreadCount,
      typing: {},
      pinnedBy: [],
      mutedBy: [],
      archivedBy: [],
      updatedAt: Date.now(),
      lastMessage: {
        text: `${userProfile.displayName} created group "${groupName.trim()}"`,
        senderId: userProfile.uid,
        type: 'text',
        createdAt: Date.now(),
        status: 'read',
      },
    };

    const ref = await addDoc(collection(db, 'chats'), newChat);
    setActiveChatId(ref.id);
    return ref.id;
  };

  const toggleArrayField = async (
    chatId: string,
    field: 'pinnedBy' | 'mutedBy' | 'archivedBy'
  ) => {
    if (!userProfile) return;
    const chat = chats.find((c) => c.id === chatId);
    if (!chat) return;
    const current = chat[field] || [];
    const next = current.includes(userProfile.uid)
      ? current.filter((id) => id !== userProfile.uid)
      : [...current, userProfile.uid];

    await updateDoc(doc(db, 'chats', chatId), { [field]: next });
  };

  const togglePinChat = (chatId: string) => toggleArrayField(chatId, 'pinnedBy');
  const toggleMuteChat = (chatId: string) => toggleArrayField(chatId, 'mutedBy');
  const toggleArchiveChat = (chatId: string) => toggleArrayField(chatId, 'archivedBy');

  const clearChatMessages = async (chatId: string) => {
    const snap = await getDocs(collection(db, 'chats', chatId, 'messages'));
    const batch = writeBatch(db);
    snap.forEach((d) => batch.delete(d.ref));
    batch.update(doc(db, 'chats', chatId), { lastMessage: null });
    await batch.commit();
  };

  return (
    <ChatContext.Provider
      value={{
        users,
        chats,
        activeChatId,
        activeChat,
        messages,
        loadingChats,
        setActiveChatId,
        sendMessage,
        setTyping,
        toggleReaction,
        deleteMessage,
        toggleStarMessage,
        createOrOpenDirectChat,
        findUserByEmail,
        createGroupChat,
        togglePinChat,
        toggleMuteChat,
        toggleArchiveChat,
        clearChatMessages,
        getOtherParticipant,
        isOtherUserTyping,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
};

export function useChat() {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error('useChat must be used within ChatProvider');
  return ctx;
}
