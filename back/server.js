const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const db =require('./db/config')
require('dotenv').config();

const app = express();
const server = http.createServer(app);

// Socket.IO setup with CORS
const io = socketIo(server, {
  cors: {
    origin: "*", // In production, specify your React Native app's origin
    methods: ["GET", "POST"],
    credentials: true
  }
});

// Middleware
app.use(cors());
app.use(express.json());


const User = require('./models/user')
const Chat = require('./models/chat')
const Message = require('./models/message');




// In-memory storage for active connections and typing status
const activeUsers = new Map(); // socketId -> userInfo
const userSockets = new Map(); // userId -> socketId
const chatRooms = new Map(); // chatId -> Set of socketIds
const typingUsers = new Map(); // chatId -> Map of userId -> isTyping



// Socket.IO connection handling
io.on('connection', async (socket) => {
  const userId = socket.userId;
  const user = socket.user;
  
  console.log(`User ${user?.name} (${userId}) connected with socket ${socket.id}`);

  // Store user connection info
  activeUsers.set(socket.id, { userId, name: user?.name, socketId: socket.id });
  userSockets.set(userId, socket.id);

 
  // Notify other users that this user is online
  socket.broadcast.emit('userOnline', {
    userId,
    name: user?.name,
    isOnline: true
  });

  // Send user's chat list
  try {
    const userChats = await Chat.find({ 
      participants: userId 
    }).populate('participants', 'userId name avatarColor isOnline lastSeen');

    const chatList = await Promise.all(userChats.map(async (chat) => {
      // Get last message for each chat
      const lastMessage = await Message.findOne({ chatId: chat.chatId })
        .sort({ createdAt: -1 });

      // Get unread count for this user
      const unreadCount = await Message.countDocuments({
        chatId: chat.chatId,
        senderId: { $ne: userId },
        'readBy.userId': { $ne: userId }
      });

      // For direct chats, get the other participant's info
      let chatName = chat.name;
      let avatarColor = '#FF6B9D';
      let isOnline = false;

      if (chat.chatType === 'direct') {
        const otherParticipant = chat.participants.find(p => p.userId !== userId);
        if (otherParticipant) {
          chatName = otherParticipant.name;
          avatarColor = otherParticipant.avatarColor;
          isOnline = otherParticipant.isOnline;
        }
      }

      return {
        id: chat.chatId,
        name: chatName,
        lastMessage: lastMessage ? lastMessage.text : '',
        lastMessageTime: lastMessage ? 
          lastMessage.createdAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '',
        unreadCount,
        isOnline,
        avatarColor,
        chatType: chat.chatType,
        participants: chat.participants.map(p => ({
          userId: p.userId,
          name: p.name,
          isOnline: p.isOnline
        }))
      };
    }));

    socket.emit('chatList', chatList);
  } catch (error) {
    console.error('Error fetching chat list:', error);
    socket.emit('error', { message: 'Failed to load chats' });
  }

  // Handle joining a chat room
  socket.on('joinChat', async (data) => {
    const { chatId } = data;
    
    try {
      // Verify user is participant in this chat
      const chat = await Chat.findOne({ 
        chatId, 
        participants: userId 
      });

      if (!chat) {
        socket.emit('error', { message: 'Chat not found or access denied' });
        return;
      }

      // Join the socket room
      socket.join(chatId);
      
      // Add to chat rooms tracking
      if (!chatRooms.has(chatId)) {
        chatRooms.set(chatId, new Set());
      }
      chatRooms.get(chatId).add(socket.id);

      console.log(`User ${user.name} joined chat ${chatId}`);

      // Load and send chat messages
      const messages = await Message.find({ chatId })
        .sort({ createdAt: 1 })
        .limit(50); // Load last 50 messages

      const formattedMessages = messages.map(msg => ({
        id: msg.messageId,
        text: msg.text,
        senderId: msg.senderId,
        senderName: msg.senderName,
        time: msg.createdAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        status: msg.status,
        timestamp: msg.createdAt
      }));

      socket.emit('chatMessages', {
        chatId,
        messages: formattedMessages
      });

      // Mark messages as delivered to this user
      await Message.updateMany(
        { 
          chatId, 
          senderId: { $ne: userId },
          'deliveredTo.userId': { $ne: userId }
        },
        {
          $push: {
            deliveredTo: {
              userId,
              deliveredAt: new Date()
            }
          }
        }
      );

    } catch (error) {
      console.error('Error joining chat:', error);
      socket.emit('error', { message: 'Failed to join chat' });
    }
  });

  // Handle leaving a chat room
  socket.on('leaveChat', (data) => {
    const { chatId } = data;
    socket.leave(chatId);
    
    if (chatRooms.has(chatId)) {
      chatRooms.get(chatId).delete(socket.id);
      if (chatRooms.get(chatId).size === 0) {
        chatRooms.delete(chatId);
      }
    }

    console.log(`User ${user.name} left chat ${chatId}`);
  });

  // Handle sending messages
  socket.on('sendMessage', async (data) => {
    const { id: messageId, chatId, text, timestamp } = data;

    try {
      // Verify user is participant in this chat
      const chat = await Chat.findOne({ 
        chatId, 
        participants: userId 
      });

      if (!chat) {
        socket.emit('error', { message: 'Chat not found or access denied' });
        return;
      }

      // Create and save message
      const message = new Message({
        messageId,
        chatId,
        text,
        senderId: userId,
        senderName: user.name,
        status: 'sent'
      });

      await message.save();

      // Update chat's last message
      await Chat.findOneAndUpdate(
        { chatId },
        {
          lastMessage: {
            text,
            senderId: userId,
            timestamp: new Date()
          }
        }
      );

      // Prepare message data for broadcast
      const messageData = {
        id: messageId,
        chatId,
        text,
        senderId: userId,
        senderName: user.name,
        timestamp: message.createdAt
      };

      // Broadcast to all users in the chat room
      socket.to(chatId).emit('message', messageData);

      // Send delivery confirmation to sender
      socket.emit('messageDelivered', { messageId });

      // Update message status to delivered for users currently in the chat
      const chatRoom = chatRooms.get(chatId);
      if (chatRoom) {
        const deliveredToUsers = [];
        chatRoom.forEach(socketId => {
          const userInfo = activeUsers.get(socketId);
          if (userInfo && userInfo.userId !== userId) {
            deliveredToUsers.push({
              userId: userInfo.userId,
              deliveredAt: new Date()
            });
          }
        });

        if (deliveredToUsers.length > 0) {
          await Message.findOneAndUpdate(
            { messageId },
            { 
              status: 'delivered',
              $push: { deliveredTo: { $each: deliveredToUsers } }
            }
          );
        }
      }

      console.log(`Message sent in chat ${chatId} by ${user.name}`);

    } catch (error) {
      console.error('Error sending message:', error);
      socket.emit('error', { message: 'Failed to send message' });
    }
  });

  // Handle marking messages as read
  socket.on('markAsRead', async (data) => {
    const { chatId, messageId } = data;

    try {
      if (messageId) {
        // Mark specific message as read
        await Message.findOneAndUpdate(
          { 
            messageId,
            'readBy.userId': { $ne: userId }
          },
          {
            status: 'read',
            $push: {
              readBy: {
                userId,
                readAt: new Date()
              }
            }
          }
        );

        // Notify sender that message was read
        const message = await Message.findOne({ messageId });
        if (message) {
          const senderSocketId = userSockets.get(message.senderId);
          if (senderSocketId) {
            io.to(senderSocketId).emit('messageRead', { messageId, readBy: userId });
          }
        }
      } else {
        // Mark all unread messages in chat as read
        const unreadMessages = await Message.find({
          chatId,
          senderId: { $ne: userId },
          'readBy.userId': { $ne: userId }
        });

        for (const message of unreadMessages) {
          await Message.findOneAndUpdate(
            { messageId: message.messageId },
            {
              status: 'read',
              $push: {
                readBy: {
                  userId,
                  readAt: new Date()
                }
              }
            }
          );

          // Notify sender
          const senderSocketId = userSockets.get(message.senderId);
          if (senderSocketId) {
            io.to(senderSocketId).emit('messageRead', { 
              messageId: message.messageId, 
              readBy: userId 
            });
          }
        }
      }

    } catch (error) {
      console.error('Error marking messages as read:', error);
    }
  });

  // Handle typing indicators
  socket.on('typing', (data) => {
    const { chatId, isTyping } = data;

    if (!typingUsers.has(chatId)) {
      typingUsers.set(chatId, new Map());
    }

    const chatTyping = typingUsers.get(chatId);
    chatTyping.set(userId, isTyping);

    // Broadcast typing status to other users in the chat
    socket.to(chatId).emit('userTyping', {
      chatId,
      userId,
      userName: user.name,
      isTyping
    });

    // Clear typing after 3 seconds of inactivity
    if (isTyping) {
      setTimeout(() => {
        if (chatTyping.has(userId) && chatTyping.get(userId)) {
          chatTyping.set(userId, false);
          socket.to(chatId).emit('userTyping', {
            chatId,
            userId,
            userName: user.name,
            isTyping: false
          });
        }
      }, 3000);
    }
  });

  // Handle creating new chat
  socket.on('createChat', async (data) => {
    const { participantUserIds, chatName } = data;

    try {
      const chatId = `chat_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const allParticipants = [userId, ...participantUserIds];

      // Verify all participants exist
      const users = await User.find({ userId: { $in: allParticipants } });
      if (users.length !== allParticipants.length) {
        socket.emit('error', { message: 'Some users not found' });
        return;
      }

      // Create chat
      const chat = new Chat({
        chatId,
        name: chatName,
        participants: allParticipants,
        chatType: allParticipants.length > 2 ? 'group' : 'direct',
        createdBy: userId
      });

      await chat.save();

      // Notify all participants about the new chat
      const chatData = {
        id: chatId,
        name: chatName || users.find(u => u.userId !== userId)?.name,
        participants: users.map(u => ({
          userId: u.userId,
          name: u.name,
          isOnline: u.isOnline
        })),
        chatType: chat.chatType,
        lastMessage: '',
        lastMessageTime: '',
        unreadCount: 0,
        isOnline: chat.chatType === 'direct' ? 
          users.find(u => u.userId !== userId)?.isOnline : true
      };

      allParticipants.forEach(participantId => {
        const participantSocketId = userSockets.get(participantId);
        if (participantSocketId) {
          io.to(participantSocketId).emit('newChat', chatData);
        }
      });

      console.log(`New chat created: ${chatId} by ${user.name}`);

    } catch (error) {
      console.error('Error creating chat:', error);
      socket.emit('error', { message: 'Failed to create chat' });
    }
  });

  // Handle disconnect
  socket.on('disconnect', async () => {
    console.log(`User ${user.name} (${userId}) disconnected`);

    // Clean up tracking data
    activeUsers.delete(socket.id);
    userSockets.delete(userId);

    // Remove from all chat rooms
    chatRooms.forEach((socketSet, chatId) => {
      socketSet.delete(socket.id);
      if (socketSet.size === 0) {
        chatRooms.delete(chatId);
      }
    });

    // Clear typing status
    typingUsers.forEach((userMap, chatId) => {
      if (userMap.has(userId)) {
        userMap.delete(userId);
        socket.to(chatId).emit('userTyping', {
          chatId,
          userId,
          userName: user.name,
          isTyping: false
        });
      }
    });

    // Update user offline status in database
    await User.findOneAndUpdate(
      { userId },
      { 
        isOnline: false, 
        lastSeen: new Date(),
        socketId: null
      }
    );

    // Notify other users that this user is offline
    socket.broadcast.emit('userOffline', {
      userId,
      name: user.name,
      isOnline: false,
      lastSeen: new Date()
    });
  });
});

// REST API Routes

// User registration (for testing - implement proper auth as needed)
app.post('/api/register', async (req, res) => {
  try {
    const { userId, name, email, password } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ $or: [{ userId }, { email }] });
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' });
    }

    // Hash password if provided
    let hashedPassword;
    if (password) {
      hashedPassword = await bcrypt.hash(password, 10);
    }

    // Generate random avatar color
    const avatarColors = ['#FF6B9D', '#4AFF4A', '#FFD700', '#FF4500', '#8A2BE2', '#00CED1'];
    const avatarColor = avatarColors[Math.floor(Math.random() * avatarColors.length)];

    const user = new User({
      userId,
      name,
      email,
      password: hashedPassword,
      avatarColor
    });

    await user.save();

    // Generate JWT token
    const token = jwt.sign(
      { userId: user.userId, name: user.name },
      JWT_SECRET,
      { expiresIn: '30d' }
    );

    res.status(201).json({
      message: 'User created successfully',
      user: {
        userId: user.userId,
        name: user.name,
        email: user.email,
        avatarColor: user.avatarColor
      },
      token
    });

  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Registration failed' });
  }
});






// Start server
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Chat server running on port ${PORT}`);
  console.log(`Socket.IO endpoint: ws://localhost:${PORT}`);
  console.log(`REST API endpoint: http://localhost:${PORT}/api`);
});

module.exports = { app, server, io };