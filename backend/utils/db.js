const fs = require('fs').promises;
const path = require('path');

const DB_FILE = path.join(__dirname, '../data/users.json');

class Database {
  async init() {
    try {
      const dir = path.dirname(DB_FILE);
      await fs.mkdir(dir, { recursive: true });
      
      try {
        await fs.access(DB_FILE);
      } catch {
        await fs.writeFile(DB_FILE, JSON.stringify({ users: {} }));
      }
    } catch (error) {
      console.error('DB init error:', error);
    }
  }

  async readData() {
    try {
      const data = await fs.readFile(DB_FILE, 'utf8');
      return JSON.parse(data);
    } catch (error) {
      return { users: {} };
    }
  }

  async writeData(data) {
    await fs.writeFile(DB_FILE, JSON.stringify(data, null, 2));
  }

  async getUser(userId) {
    const data = await this.readData();
    return data.users[userId] || null;
  }

  async saveUser(userId, userData) {
    const data = await this.readData();
    data.users[userId] = {
      ...data.users[userId],
      ...userData,
      updatedAt: new Date().toISOString()
    };
    await this.writeData(data);
    return data.users[userId];
  }

  async saveAccessToken(userId, accessToken) {
    return this.saveUser(userId, { accessToken, linkedAt: new Date().toISOString() });
  }

  async getAccessToken(userId) {
    const user = await this.getUser(userId);
    return user?.accessToken || null;
  }

  async saveTransactions(userId, transactions) {
    return this.saveUser(userId, { 
      transactions,
      transactionsUpdatedAt: new Date().toISOString()
    });
  }
}

module.exports = new Database();
