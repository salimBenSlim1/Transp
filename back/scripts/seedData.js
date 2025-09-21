const mongoose = require('mongoose');
require('dotenv').config();

// Import your models (adjust paths as needed)
const User = require('../models/User');
const Chat = require('../models/Chat');
const Message = require('../models/Message');

// If you have separate model files, create them. Otherwise, define schemas here:
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/chatapp';

async function connectDB() {
  try {
    await mongoose.connect(MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('Connected to MongoDB');
  } catch (error) {
    console.error('MongoDB connection error:', error);
    process.exit(1);
  }
}
// Sample data
const sampleUsers = [
  {
    userId: 'user123',
    name: 'You',
    email: 'you@example.com',
    avatarColor: '#FF6B9D',
    isOnline: true
  },
  {
    userId: 'alice123',
    name: 'Alice Johnson',
    email: 'alice@example.com',
    avatarColor: '#4AFF4A',
    isOnline: true
  },
  {
    userId: 'bob456', 
    name: 'Bob Smith',
    email: 'bob@example.com',
    avatarColor: '#FFD700',
    isOnline: false
  },
  {
    userId: 'sarah789',
    name: 'Sarah Wilson',
    email: 'sarah@example.com',
    avatarColor: '#FF4500',
    isOnline: true
  },
  {
    userId: 'mike001',
    name: 'Mike Davis',
    email: 'mike@example.com',
    avatarColor: '#8A2BE2',
    isOnline: false
  },
  {
    userId: 'emma002',
    name: 'Emma Thompson',
    email: 'emma@example.com',
    avatarColor: '#00CED1',
    isOnline: true
  }
];

const sampleChats = [
  {
    chatId: 'chat1',
    name: 'Alice Johnson',
    participants: ['user123', 'alice123'],
    chatType: 'direct',
    createdBy: 'user123'
  },
  {
    chatId: 'chat2',
    name: 'Bob Smith',
    participants: ['user123', 'bob456'],
    chatType: 'direct',
    createdBy: 'user123'
  },
  {
    chatId: 'chat3',
    name: 'Dev Team',
    participants: ['user123', 'sarah789', 'mike001', 'emma002'],
    chatType: 'group',
    createdBy: 'user123'
  },
  {
    chatId: 'chat4',
    name: 'Work Updates',
    participants: ['user123', 'alice123', 'bob456'],
    chatType: 'group',
    createdBy: 'alice123'
  }
];

const sampleMessages = [
  // Chat 1 - Alice Johnson
  {
    messageId: 'msg1',
    chatId: 'chat1',
    text: 'Hey! How are you doing today?',
    senderId: 'alice123',
    senderName: 'Alice Johnson',
    status: 'read'
  },
  {
    messageId: 'msg2',
    chatId: 'chat1',
    text: 'I was thinking about our project discussion yesterday.',
    senderId: 'alice123',
    senderName: 'Alice Johnson',
    status: 'delivered'
  },
  {
    messageId: 'msg3',
    chatId: 'chat1',
    text: 'I\'m doing great! The project is coming along nicely.',
    senderId: 'user123',
    senderName: 'You',
    status: 'read'
  },

  // Chat 2 - Bob Smith
  {
    messageId: 'msg4',
    chatId: 'chat2',
    text: 'The meeting went really well!',
    senderId: 'user123',
    senderName: 'You',
    status: 'read'
  },
  {
    messageId: 'msg5',
    chatId: 'chat2',
    text: 'See you tomorrow!',
    senderId: 'bob456',
    senderName: 'Bob Smith',
    status: 'delivered'
  },

  // Chat 3 - Dev Team
  {
    messageId: 'msg6',
    chatId: 'chat3',
    text: 'Anyone free for a quick sync?',
    senderId: 'user123',
    senderName: 'You',
    status: 'read'
  },
  {
    messageId: 'msg7',
    chatId: 'chat3',
    text: 'That sounds great!',
    senderId: 'sarah789',
    senderName: 'Sarah Wilson',
    status: 'delivered'
  },
  {
    messageId: 'msg8',
    chatId: 'chat3',
    text: 'I can join in 10 minutes',
    senderId: 'emma002',
    senderName: 'Emma Thompson',
    status: 'delivered'
  },
  {
    messageId: 'msg9',
    chatId: 'chat3',
    text: 'Perfect! Let\'s meet in the main conference room',
    senderId: 'user123',
    senderName: 'You',
    status: 'sent'
  },

  // Chat 4 - Work Updates
  {
    messageId: 'msg10',
    chatId: 'chat4',
    text: 'Meeting at 3 PM in conference room A',
    senderId: 'alice123',
    senderName: 'Alice Johnson',
    status: 'delivered'
  },
  {
    messageId: 'msg11',
    chatId: 'chat4',
    text: 'Got it, I\'ll be there',
    senderId: 'bob456',
    senderName: 'Bob Smith',
    status: 'read'
  }
];

async function seedDatabase() {
  try {
    console.log('🌱 Starting database seeding...');

    // Clear existing data
    console.log('🧹 Clearing existing data...');
    await User.deleteMany({});
    await Chat.deleteMany({});
    await Message.deleteMany({});

    // Insert users
    console.log('👤 Creating users...');
    const createdUsers = await User.insertMany(sampleUsers);
    console.log(`✅ Created ${createdUsers.length} users`);

    // Insert chats
    console.log('💬 Creating chats...');
    const createdChats = await Chat.insertMany(sampleChats);
    console.log(`✅ Created ${createdChats.length} chats`);

    // Insert messages with proper timestamps
    console.log('📝 Creating messages...');
    const messagesWithTimestamps = sampleMessages.map((msg, index) => ({
      ...msg,
      createdAt: new Date(Date.now() - (sampleMessages.length - index) * 300000), // 5 minutes apart
      updatedAt: new Date(Date.now() - (sampleMessages.length - index) * 300000)
    }));

    const createdMessages = await Message.insertMany(messagesWithTimestamps);
    console.log(`✅ Created ${createdMessages.length} messages`);

    // Update chats with last messages
    console.log('🔄 Updating chat last messages...');
    for (const chat of createdChats) {
      const lastMessage = await Message.findOne({ chatId: chat.chatId })
        .sort({ createdAt: -1 });
      
      if (lastMessage) {
        await Chat.findOneAndUpdate(
          { chatId: chat.chatId },
          {
            lastMessage: {
              text: lastMessage.text,
              senderId: lastMessage.senderId,
              timestamp: lastMessage.createdAt
            }
          }
        );
      }
    }

    console.log('🎉 Database seeding completed successfully!');
    console.log('\n📊 Summary:');
    console.log(`Users: ${createdUsers.length}`);
    console.log(`Chats: ${createdChats.length}`);
    console.log(`Messages: ${createdMessages.length}`);
    
    console.log('\n🔐 Test Users:');
    console.log('Main user: user123 (You)');
    console.log('Alice: alice123');
    console.log('Bob: bob456');
    console.log('Sarah: sarah789');
    console.log('Mike: mike001');
    console.log('Emma: emma002');

  } catch (error) {
    console.error('❌ Error seeding database:', error);
  } finally {
    await mongoose.connection.close();
    console.log('📡 Database connection closed');
    process.exit(0);
  }
}

// Run the seeder
if (require.main === module) {
  connectDB().then(seedDatabase);
}

module.exports = { seedDatabase, connectDB };