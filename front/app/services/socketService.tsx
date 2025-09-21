import io from 'socket.io-client';
import AsyncStorage from '@react-native-async-storage/async-storage';

class SocketService {
  constructor() {
    this.socket = null;
    this.isConnected = false;
    this.listeners = new Map();
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
  }

  // Initialize socket connection
  async connect(serverUrl = null) {
    try {
      const token = await AsyncStorage.getItem('authToken');
      if (!token) {
        throw new Error('No authentication token found');
      }

      const url = serverUrl || (__DEV__ ? 'http://localhost:3000' : 'https://your-production-url.com');
      
      if (this.socket) {
        this.socket.disconnect();
      }

      this.socket = io(url, {
        auth: { token },
        transports: ['websocket', 'polling'],
        timeout: 20000,
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        maxReconnectionAttempts: this.maxReconnectAttempts,
        forceNew: true
      });

      this.setupBaseListeners();
      return this.socket;

    } catch (error) {
      console.error('Socket connection error:', error);
      throw error;
    }
  }

  setupBaseListeners() {
    if (!this.socket) return;

    this.socket.on('connect', () => {
      console.log('✅ Connected to server:', this.socket.id);
      this.isConnected = true;
      this.reconnectAttempts = 0;
      this.emit('connection_status', { connected: true });
    });

    this.socket.on('disconnect', (reason) => {
      console.log('❌ Disconnected:', reason);
      this.isConnected = false;
      this.emit('connection_status', { connected: false, reason });
    });

    this.socket.on('connect_error', (error) => {
      console.error('🔴 Connection error:', error);
      this.reconnectAttempts++;
      this.emit('connection_error', { error, attempts: this.reconnectAttempts });
      
      if (this.reconnectAttempts >= this.maxReconnectAttempts) {
        this.emit('max_reconnect_attempts_reached');
      }
    });

    this.socket.on('reconnect', (attemptNumber) => {
      console.log('🔄 Reconnected after', attemptNumber, 'attempts');
      this.reconnectAttempts = 0;
      this.emit('reconnected', { attempts: attemptNumber });
    });

    this.socket.on('reconnect_failed', () => {
      console.log('💥 Reconnection failed');
      this.emit('reconnect_failed');
    });
  }

  // Event emitter functionality
  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event).add(callback);

    // If it's a socket event, set up the socket listener
    if (this.socket && !this.socket.hasListeners(event)) {
      this.socket.on(event, (data) => {
        this.emit(event, data);
      });
    }
  }

  off(event, callback) {
    if (this.listeners.has(event)) {
      this.listeners.get(event).delete(callback);
      if (this.listeners.get(event).size === 0) {
        this.listeners.delete(event);
        if (this.socket) {
          this.socket.off(event);
        }
      }
    }
  }

  emit(event, data) {
    // Emit to internal listeners
    if (this.listeners.has(event)) {
      this.listeners.get(event).forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error(`Error in ${event} listener:`, error);
        }
      });
    }
  }

  // Socket emission methods
  send(event, data) {
    if (this.socket && this.isConnected) {
      this.socket.emit(event, data);
      return true;
    } else {
      console.warn(`Cannot send ${event}: Socket not connected`);
      return false;
    }
  }

  // Chat-specific methods
  joinChat(chatId) {
    return this.send('joinChat', { chatId });
  }

  leaveChat(chatId) {
    return this.send('leaveChat', { chatId });
  }

  sendMessage(messageData) {
    return this.send('sendMessage', messageData);
  }

  markAsRead(chatId, messageId = null) {
    return this.send('markAsRead', { chatId, messageId });
  }

  sendTyping(chatId, userId, isTyping) {
    return this.send('typing', { chatId, userId, isTyping });
  }

  createChat(participantUserIds, chatName = null) {
    return this.send('createChat', { participantUserIds, chatName });
  }

  sendReaction(chatId, messageId, emoji, userId) {
    return this.send('messageReaction', { chatId, messageId, emoji, userId });
  }

  requestChatList() {
    return this.send('requestChatList');
  }

  requestChatMessages(chatId, limit = 50, offset = 0) {
    return this.send('requestChatMessages', { chatId, limit, offset });
  }

  // Connection management
  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
    }
    this.listeners.clear();
  }

  reconnect() {
    if (this.socket) {
      this.socket.connect();
    }
  }

  isSocketConnected() {
    return this.socket && this.isConnected;
  }

  getSocketId() {
    return this.socket ? this.socket.id : null;
  }
}

// Create singleton instance
const socketService = new SocketService();

export default socketService;