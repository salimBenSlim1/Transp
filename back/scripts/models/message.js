const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  messageId: { 
    type: String, 
    required: true, 
    unique: true,
    trim: true
  },
  chatId: { 
    type: String, 
    required: true, 
    ref: 'Chat',
    index: true
  },
  text: { 
    type: String, 
    required: true,
    maxlength: 5000
  },
  senderId: { 
    type: String, 
    required: true, 
    ref: 'User',
    index: true
  },
  senderName: {
    type: String,
    required: true
  },
  messageType: { 
    type: String, 
    enum: ['text', 'image', 'file', 'audio', 'video', 'location', 'system'], 
    default: 'text' 
  },
  status: { 
    type: String, 
    enum: ['sent', 'delivered', 'read'], 
    default: 'sent',
    index: true
  },
  
  // File/Media attachments
  attachments: [{
    url: String,
    filename: String,
    mimetype: String,
    size: Number, // in bytes
    thumbnail: String // for images/videos
  }],
  
  // Message reactions
  reactions: [{
    userId: String,
    emoji: String,
    addedAt: {
      type: Date,
      default: Date.now
    }
  }],
  
  // Reply/Thread functionality
  replyTo: {
    messageId: String,
    text: String,
    senderId: String,
    senderName: String
  },
  
  // Read receipts
  readBy: [{
    userId: {
      type: String,
      required: true
    },
    readAt: {
      type: Date,
      default: Date.now
    }
  }],
  
  // Delivery receipts
  deliveredTo: [{
    userId: {
      type: String,
      required: true
    },
    deliveredAt: {
      type: Date,
      default: Date.now
    }
  }],
  
  // Message editing
  editHistory: [{
    text: String,
    editedAt: {
      type: Date,
      default: Date.now
    }
  }],
  isEdited: {
    type: Boolean,
    default: false
  },
  
  // Message deletion
  isDeleted: {
    type: Boolean,
    default: false
  },
  deletedAt: Date,
  deletedBy: String,
  
  // System messages (join/leave notifications, etc.)
  systemData: {
    action: {
      type: String,
      enum: ['user_joined', 'user_left', 'user_added', 'user_removed', 'chat_created', 'name_changed', 'admin_added', 'admin_removed']
    },
    targetUserId: String,
    targetUserName: String,
    additionalData: mongoose.Schema.Types.Mixed
  },
  
  // Message priority/importance
  priority: {
    type: String,
    enum: ['normal', 'high', 'urgent'],
    default: 'normal'
  },
  
  // Location data for location messages
  location: {
    latitude: Number,
    longitude: Number,
    address: String
  },
  
  // Expiration for temporary messages
  expiresAt: Date,
  
  // Metadata
  metadata: {
    deviceInfo: String,
    appVersion: String,
    platform: String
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

// Compound indexes for better query performance
messageSchema.index({ chatId: 1, createdAt: -1 });
messageSchema.index({ senderId: 1, createdAt: -1 });
messageSchema.index({ chatId: 1, status: 1 });
messageSchema.index({ chatId: 1, isDeleted: 1, createdAt: -1 });
messageSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 }); // TTL index for expiring messages

// Text search index
messageSchema.index({ text: 'text', senderName: 'text' });

// Virtual for formatted time
messageSchema.virtual('formattedTime').get(function() {
  return this.createdAt.toLocaleTimeString([], { 
    hour: '2-digit', 
    minute: '2-digit' 
  });
});

// Instance methods
messageSchema.methods.markAsDelivered = function(userId) {
  if (!this.deliveredTo.some(d => d.userId === userId)) {
    this.deliveredTo.push({
      userId,
      deliveredAt: new Date()
    });
    
    // Update status if this is the first delivery
    if (this.status === 'sent') {
      this.status = 'delivered';
    }
    
    return true;
  }
  return false;
};

messageSchema.methods.markAsRead = function(userId) {
  // First mark as delivered if not already
  this.markAsDelivered(userId);
  
  if (!this.readBy.some(r => r.userId === userId)) {
    this.readBy.push({
      userId,
      readAt: new Date()
    });
    
    this.status = 'read';
    return true;
  }
  return false;
};

messageSchema.methods.addReaction = function(userId, emoji) {
  // Remove existing reaction from this user
  this.reactions = this.reactions.filter(r => r.userId !== userId);
  
  // Add new reaction
  this.reactions.push({
    userId,
    emoji,
    addedAt: new Date()
  });
  
  return true;
};

messageSchema.methods.removeReaction = function(userId) {
  const initialLength = this.reactions.length;
  this.reactions = this.reactions.filter(r => r.userId !== userId);
  return this.reactions.length < initialLength;
};

messageSchema.methods.editMessage = function(newText, editedBy) {
  if (this.senderId !== editedBy) {
    throw new Error('Only the sender can edit this message');
  }
  
  // Store original text in edit history
  if (!this.isEdited) {
    this.editHistory.push({
      text: this.text,
      editedAt: this.createdAt
    });
  }
  
  // Update message
  this.text = newText;
  this.isEdited = true;
  this.editHistory.push({
    text: newText,
    editedAt: new Date()
  });
  
  return true;
};

messageSchema.methods.deleteMessage = function(deletedBy, isAdmin = false) {
  if (this.senderId !== deletedBy && !isAdmin) {
    throw new Error('Only the sender or admin can delete this message');
  }
  
  this.isDeleted = true;
  this.deletedAt = new Date();
  this.deletedBy = deletedBy;
  this.text = 'This message was deleted';
  
  return true;
};

messageSchema.methods.isReadBy = function(userId) {
  return this.readBy.some(r => r.userId === userId);
};

messageSchema.methods.isDeliveredTo = function(userId) {
  return this.deliveredTo.some(d => d.userId === userId);
};

messageSchema.methods.getReactionSummary = function() {
  const summary = {};
  this.reactions.forEach(reaction => {
    if (!summary[reaction.emoji]) {
      summary[reaction.emoji] = {
        count: 0,
        users: []
      };
    }
    summary[reaction.emoji].count += 1;
    summary[reaction.emoji].users.push(reaction.userId);
  });
  return summary;
};

// Static methods
messageSchema.statics.findByChatId = function(chatId, options = {}) {
  const {
    limit = 50,
    skip = 0,
    includeDeleted = false
  } = options;
  
  const query = { chatId };
  if (!includeDeleted) {
    query.isDeleted = { $ne: true };
  }
  
  return this.find(query)
    .sort({ createdAt: -1 })
    .limit(limit)
    .skip(skip);
};

messageSchema.statics.findUnreadMessages = function(chatId, userId) {
  return this.find({
    chatId,
    senderId: { $ne: userId },
    'readBy.userId': { $ne: userId },
    isDeleted: { $ne: true }
  }).sort({ createdAt: 1 });
};

messageSchema.statics.countUnreadMessages = function(chatId, userId) {
  return this.countDocuments({
    chatId,
    senderId: { $ne: userId },
    'readBy.userId': { $ne: userId },
    isDeleted: { $ne: true }
  });
};

messageSchema.statics.searchMessages = function(chatId, searchTerm, options = {}) {
  const {
    limit = 20,
    messageType = 'text'
  } = options;
  
  return this.find({
    chatId,
    messageType,
    isDeleted: { $ne: true },
    $text: { $search: searchTerm }
  }, {
    score: { $meta: 'textScore' }
  })
  .sort({ score: { $meta: 'textScore' }, createdAt: -1 })
  .limit(limit);
};

messageSchema.statics.getMessageStats = function(chatId, userId = null) {
  const pipeline = [
    { $match: { chatId, isDeleted: { $ne: true } } }
  ];
  
  if (userId) {
    pipeline.push({ $match: { senderId: userId } });
  }
  
  pipeline.push(
    {
      $group: {
        _id: null,
        totalMessages: { $sum: 1 },
        messageTypes: {
          $push: '$messageType'
        },
        averageLength: {
          $avg: { $strLenCP: '$text' }
        },
        firstMessage: { $min: '$createdAt' },
        lastMessage: { $max: '$createdAt' }
      }
    },
    {
      $project: {
        _id: 0,
        totalMessages: 1,
        averageLength: { $round: ['$averageLength', 2] },
        firstMessage: 1,
        lastMessage: 1,
        messageTypes: {
          $reduce: {
            input: '$messageTypes',
            initialValue: {},
            in: {
              $mergeObjects: [
                '$value',
                {
                  $arrayToObject: [
                    [{ k: '$this', v: { $add: [{ $ifNull: [{ $getField: { field: '$this', input: '$value' } }, 0] }, 1] } }]
                  ]
                }
              ]
            }
          }
        }
      }
    }
  );
  
  return this.aggregate(pipeline);
};

messageSchema.statics.createSystemMessage = function(chatId, senderId, senderName, action, targetUserId = null, targetUserName = null, additionalData = {}) {
  const systemMessages = {
    user_joined: `${senderName} joined the chat`,
    user_left: `${senderName} left the chat`,
    user_added: `${senderName} added ${targetUserName} to the chat`,
    user_removed: `${senderName} removed ${targetUserName} from the chat`,
    chat_created: `${senderName} created the chat`,
    name_changed: `${senderName} changed the chat name`,
    admin_added: `${senderName} made ${targetUserName} an admin`,
    admin_removed: `${senderName} removed ${targetUserName} as admin`
  };
  
  const messageId = `system_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  return this.create({
    messageId,
    chatId,
    text: systemMessages[action] || 'System message',
    senderId,
    senderName,
    messageType: 'system',
    status: 'delivered',
    systemData: {
      action,
      targetUserId,
      targetUserName,
      additionalData
    }
  });
};

// Pre-save middleware
messageSchema.pre('save', function(next) {
  // Validate reply-to message exists
  if (this.replyTo && this.replyTo.messageId) {
    // In a real implementation, you might want to validate the reply-to message exists
    // This is a simplified version
  }
  
  // Set expiration for temporary messages
  if (this.messageType === 'temporary' && !this.expiresAt) {
    this.expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
  }
  
  next();
});

// Post-save middleware to update chat's last message
messageSchema.post('save', async function(doc) {
  if (!doc.isDeleted && doc.messageType !== 'system') {
    try {
      const Chat = mongoose.model('Chat');
      await Chat.findOneAndUpdate(
        { chatId: doc.chatId },
        {
          $set: {
            'lastMessage.text': doc.text,
            'lastMessage.senderId': doc.senderId,
            'lastMessage.senderName': doc.senderName,
            'lastMessage.timestamp': doc.createdAt,
            'lastMessage.messageType': doc.messageType
          },
          $inc: { messageCount: 1 }
        }
      );
    } catch (error) {
      console.error('Error updating chat last message:', error);
    }
  }
});

const Message = mongoose.model('Message', messageSchema);

module.exports = Message;