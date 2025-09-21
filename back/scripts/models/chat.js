const mongoose = require('mongoose');

const chatSchema = new mongoose.Schema({
  chatId: { 
    type: String, 
    required: true, 
    unique: true,
    trim: true
  },
  name: {
    type: String,
    trim: true,
    maxlength: 100
  },
  description: {
    type: String,
    maxlength: 500,
    default: ''
  },
  participants: [{ 
    type: String, // userId
    required: true
  }],
  admins: [{ 
    type: String // userId - only for group chats
  }],
  chatType: { 
    type: String, 
    enum: ['direct', 'group'], 
    default: 'direct' 
  },
  lastMessage: {
    text: {
      type: String,
      default: ''
    },
    senderId: String,
    senderName: String,
    timestamp: Date,
    messageType: {
      type: String,
      enum: ['text', 'image', 'file', 'system'],
      default: 'text'
    }
  },
  settings: {
    allowNewMembers: {
      type: Boolean,
      default: true
    },
    muteNotifications: [{
      userId: String,
      mutedUntil: Date
    }],
    isArchived: {
      type: Boolean,
      default: false
    },
    isPinned: [{
      userId: String,
      pinnedAt: Date
    }]
  },
  avatar: {
    url: String,
    color: {
      type: String,
      default: '#FF6B9D'
    }
  },
  createdBy: { 
    type: String, 
    required: true 
  },
  isActive: {
    type: Boolean,
    default: true
  },
  messageCount: {
    type: Number,
    default: 0
  }
}, { 
  timestamps: true,
  toJSON: {
    transform: function(doc, ret) {
      delete ret.__v;
      return ret;
    }
  }
});

// Indexes for better query performance
chatSchema.index({ chatId: 1 });
chatSchema.index({ participants: 1 });
chatSchema.index({ chatType: 1 });
chatSchema.index({ 'lastMessage.timestamp': -1 });
chatSchema.index({ createdAt: -1 });

// Virtual for participant count
chatSchema.virtual('participantCount').get(function() {
  return this.participants ? this.participants.length : 0;
});

// Instance methods
chatSchema.methods.addParticipant = function(userId) {
  if (!this.participants.includes(userId)) {
    this.participants.push(userId);
    return true;
  }
  return false;
};

chatSchema.methods.removeParticipant = function(userId) {
  const index = this.participants.indexOf(userId);
  if (index > -1) {
    this.participants.splice(index, 1);
    // Also remove from admins if they were an admin
    const adminIndex = this.admins.indexOf(userId);
    if (adminIndex > -1) {
      this.admins.splice(adminIndex, 1);
    }
    return true;
  }
  return false;
};

chatSchema.methods.addAdmin = function(userId) {
  if (this.participants.includes(userId) && !this.admins.includes(userId)) {
    this.admins.push(userId);
    return true;
  }
  return false;
};

chatSchema.methods.removeAdmin = function(userId) {
  const index = this.admins.indexOf(userId);
  if (index > -1) {
    this.admins.splice(index, 1);
    return true;
  }
  return false;
};

chatSchema.methods.isAdmin = function(userId) {
  return this.admins.includes(userId);
};

chatSchema.methods.isParticipant = function(userId) {
  return this.participants.includes(userId);
};

chatSchema.methods.isMuted = function(userId) {
  const mutedUser = this.settings.muteNotifications.find(m => m.userId === userId);
  if (!mutedUser) return false;
  
  if (mutedUser.mutedUntil && mutedUser.mutedUntil < new Date()) {
    // Remove expired mute
    this.settings.muteNotifications = this.settings.muteNotifications.filter(m => m.userId !== userId);
    return false;
  }
  
  return true;
};

chatSchema.methods.muteChat = function(userId, duration = null) {
  // Remove existing mute first
  this.settings.muteNotifications = this.settings.muteNotifications.filter(m => m.userId !== userId);
  
  const muteUntil = duration ? new Date(Date.now() + duration) : null;
  this.settings.muteNotifications.push({
    userId,
    mutedUntil: muteUntil
  });
};

chatSchema.methods.unmuteChat = function(userId) {
  this.settings.muteNotifications = this.settings.muteNotifications.filter(m => m.userId !== userId);
};

chatSchema.methods.isPinned = function(userId) {
  return this.settings.isPinned.some(p => p.userId === userId);
};

chatSchema.methods.pinChat = function(userId) {
  if (!this.isPinned(userId)) {
    this.settings.isPinned.push({
      userId,
      pinnedAt: new Date()
    });
    return true;
  }
  return false;
};

chatSchema.methods.unpinChat = function(userId) {
  const initialLength = this.settings.isPinned.length;
  this.settings.isPinned = this.settings.isPinned.filter(p => p.userId !== userId);
  return this.settings.isPinned.length < initialLength;
};

chatSchema.methods.updateLastMessage = function(message) {
  this.lastMessage = {
    text: message.text,
    senderId: message.senderId,
    senderName: message.senderName,
    timestamp: message.createdAt || new Date(),
    messageType: message.messageType || 'text'
  };
  this.messageCount += 1;
};

// Static methods
chatSchema.statics.findByParticipant = function(userId) {
  return this.find({ 
    participants: userId,
    isActive: true 
  }).sort({ 'lastMessage.timestamp': -1 });
};

chatSchema.statics.findDirectChat = function(userId1, userId2) {
  return this.findOne({
    chatType: 'direct',
    participants: { $all: [userId1, userId2], $size: 2 },
    isActive: true
  });
};

chatSchema.statics.createDirectChat = function(userId1, userId2, createdBy) {
  const chatId = `direct_${[userId1, userId2].sort().join('_')}_${Date.now()}`;
  
  return this.create({
    chatId,
    participants: [userId1, userId2],
    chatType: 'direct',
    createdBy,
    admins: []
  });
};

chatSchema.statics.createGroupChat = function(name, participants, createdBy, description = '') {
  const chatId = `group_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  // Ensure creator is in participants and admins
  if (!participants.includes(createdBy)) {
    participants.push(createdBy);
  }
  
  return this.create({
    chatId,
    name,
    description,
    participants,
    chatType: 'group',
    createdBy,
    admins: [createdBy], // Creator is automatically an admin
    avatar: {
      color: ['#FF6B9D', '#4AFF4A', '#FFD700', '#FF4500', '#8A2BE2', '#00CED1'][
        Math.floor(Math.random() * 6)
      ]
    }
  });
};

// Pre-save middleware
chatSchema.pre('save', function(next) {
  // Ensure direct chats have exactly 2 participants
  if (this.chatType === 'direct' && this.participants.length !== 2) {
    return next(new Error('Direct chats must have exactly 2 participants'));
  }
  
  // Ensure group chats have at least 2 participants
  if (this.chatType === 'group' && this.participants.length < 2) {
    return next(new Error('Group chats must have at least 2 participants'));
  }
  
  // For direct chats, clear name and admins
  if (this.chatType === 'direct') {
    this.name = undefined;
    this.admins = [];
  }
  
  next();
});

const Chat = mongoose.model('Chat', chatSchema);

module.exports = Chat;