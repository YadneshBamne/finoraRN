import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { LinkExit, LinkSuccess, PlaidLink } from 'react-native-plaid-link-sdk';
import { CONFIG } from '../config';
import { plaidAPI } from '../services/api';

interface PlaidLinkButtonProps {
  onSuccess: () => void;
}

export default function PlaidLinkButton({ onSuccess }: PlaidLinkButtonProps) {
  const [linkToken, setLinkToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    createLinkToken();
  }, []);

  const createLinkToken = async () => {
    try {
      setLoading(true);
      const data = await plaidAPI.createLinkToken(CONFIG.USER_ID);
      setLinkToken(data.link_token);
    } catch (error: any) {
      console.error('Error creating link token:', error);
      Alert.alert('Error', 'Failed to initialize Plaid Link');
    } finally {
      setLoading(false);
    }
  };

  const handleSuccess = async (success: LinkSuccess) => {
    try {
      setLoading(true);
      await plaidAPI.exchangePublicToken(success.publicToken, CONFIG.USER_ID);
      Alert.alert('Success', 'Bank account linked successfully!');
      onSuccess();
    } catch (error: any) {
      console.error('Error exchanging token:', error);
      Alert.alert('Error', 'Failed to link bank account');
    } finally {
      setLoading(false);
    }
  };

  const handleExit = (exit: LinkExit) => {
    console.log('Plaid Link exit:', exit);
    if (exit.error) {
      Alert.alert('Error', exit.error.error_message || 'Failed to link account');
    }
  };

  if (loading) {
    return (
      <TouchableOpacity style={[styles.button, styles.buttonDisabled]} disabled>
        <ActivityIndicator color="#fff" />
      </TouchableOpacity>
    );
  }

  if (!linkToken) {
    return (
      <TouchableOpacity style={[styles.button, styles.buttonDisabled]} disabled>
        <Text style={styles.buttonText}>Loading...</Text>
      </TouchableOpacity>
    );
  }

  return (
    <PlaidLink
      tokenConfig={{ token: linkToken }}
      onSuccess={handleSuccess}
      onExit={handleExit}
    >
      <TouchableOpacity style={styles.button}>
        <Text style={styles.buttonText}>🏦 Link Bank Account</Text>
      </TouchableOpacity>
    </PlaidLink>
  );
}

const styles = StyleSheet.create({
  button: {
    backgroundColor: '#4F46E5',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  buttonDisabled: {
    backgroundColor: '#9CA3AF',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
