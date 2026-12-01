export interface UserProfile {
  uid: string;
  displayName: string;
  phoneNumber: string;
  email?: string;
  photoURL: string;
  about: string;
  isOnline: boolean;
  lastSeen: number; // epoch ms
  createdAt: number;
  avatarColor?: string;
}

export type MessageStatus = 'sending' | 'sent' | 'delivered' | 'read';
export type MessageType = 'text' | 'image' | 'audio' | 'file';

export interface ReplyPreview {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  type: MessageType;
}

export interface Message {
  id: string;
  chatId: string;
  senderId: string;
  text: string;
  type: MessageType;
  mediaUrl?: string;
  fileName?: string;
  fileSize?: string;
  audioDuration?: number;
  replyTo?: ReplyPreview;
  reactions?: Record<string, string[]>; // emoji -> array of uids
  status: MessageStatus;
  createdAt: number;
  edited?: boolean;
  deletedForEveryone?: boolean;
  starredBy?: string[];
}

export interface Chat {
  id: string;
  participants: string[];
  isGroup?: boolean;
  groupName?: string;
  groupAvatar?: string;
  groupAdmin?: string;
  lastMessage?: {
    text: string;
    senderId: string;
    type: MessageType;
    createdAt: number;
    status: MessageStatus;
  };
  unreadCount: Record<string, number>;
  typing: Record<string, number>; // uid -> timestamp ms
  pinnedBy?: string[];
  mutedBy?: string[];
  archivedBy?: string[];
  updatedAt: number;
}

export type ThemeMode = 'light' | 'dark' | 'system';
export type WallpaperId = 'doodle' | 'teal' | 'sage' | 'lavender' | 'midnight' | 'ocean';
export type FontSizeOption = 'small' | 'medium' | 'large';

export interface AppSettings {
  theme: ThemeMode;
  wallpaper: WallpaperId;
  showDoodle: boolean;
  enterIsSend: boolean;
  fontSize: FontSizeOption;
  messageSounds: boolean;
  desktopNotifications: boolean;
  readReceipts: boolean;
  lastSeenVisible: 'everyone' | 'contacts' | 'nobody';
  profilePhotoVisible: 'everyone' | 'contacts' | 'nobody';
}

export interface StatusUpdate {
  id: string;
  uid: string;
  userName: string;
  userAvatar: string;
  userColor?: string;
  text: string;
  bgColor: string;
  createdAt: number;
  viewedBy: string[];
}
