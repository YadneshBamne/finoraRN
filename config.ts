import Constants from 'expo-constants';

const getApiUrl = () => {
  if (__DEV__) {
    // For iOS Simulator
    if (Constants.platform?.ios) {
      return 'http://localhost:3000/api';
    }
    // For Android Emulator
    if (Constants.platform?.android) {
      return 'http://10.0.2.2:3000/api';
    }
    // For Physical Device - Replace with your computer's IP
    // Find your IP: Windows (ipconfig), Mac/Linux (ifconfig)
    return 'http://192.168.1.100:3000/api'; // UPDATE THIS WITH YOUR IP
  }
  
  return 'https://your-production-url.com/api';
};

export const CONFIG = {
  API_URL: getApiUrl(),
  USER_ID: 'user_123', // Hardcoded for demo, use auth later
};
