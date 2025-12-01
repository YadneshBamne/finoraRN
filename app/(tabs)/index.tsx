import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import AccountCard from '../../components/AccountCard';
import PlaidLinkButton from '../../components/PlaidLink';
import { CONFIG } from '../../config';
import { plaidAPI } from '../../services/api';

export default function DashboardScreen() {
  const [isLinked, setIsLinked] = useState(false);
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    checkLinkStatus();
  }, []);

  const checkLinkStatus = async () => {
    try {
      const statusData = await plaidAPI.getStatus(CONFIG.USER_ID);
      setIsLinked(statusData.isLinked);
      
      if (statusData.isLinked) {
        await fetchAccounts();
      }
    } catch (error: any) {
      console.error('Error checking status:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchAccounts = async () => {
    try {
      const data = await plaidAPI.getAccounts(CONFIG.USER_ID);
      setAccounts(data.accounts || []);
    } catch (error: any) {
      console.error('Error fetching accounts:', error);
      Alert.alert('Error', 'Failed to fetch accounts');
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchAccounts();
    setRefreshing(false);
  };

  const handleLinkSuccess = () => {
    setIsLinked(true);
    fetchAccounts();
  };

  const calculateTotalBalance = () => {
    return accounts.reduce((sum, acc: any) => sum + (acc.balances.current || 0), 0);
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#4F46E5" />
      </View>
    );
  }

  if (!isLinked) {
    return (
      <View style={styles.container}>
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>🏦</Text>
          <Text style={styles.emptyTitle}>Welcome to Financial Coach AI</Text>
          <Text style={styles.emptySubtitle}>
            Link your bank account to get started with personalized financial insights
          </Text>
          <View style={styles.linkButtonContainer}>
            <PlaidLinkButton onSuccess={handleLinkSuccess} />
          </View>
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
      }
    >
      <View style={styles.header}>
        <Text style={styles.greeting}>Good morning! 👋</Text>
        <Text style={styles.subtitle}>Here's your financial overview</Text>
      </View>

      <View style={styles.totalBalanceCard}>
        <Text style={styles.totalLabel}>Total Balance</Text>
        <Text style={styles.totalAmount}>
          ${calculateTotalBalance().toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}
        </Text>
        <Text style={styles.accountCount}>
          {accounts.length} {accounts.length === 1 ? 'Account' : 'Accounts'}
        </Text>
      </View>

      <Text style={styles.sectionTitle}>Your Accounts</Text>
      
      {accounts.map((account: any) => (
        <AccountCard key={account.account_id} account={account} />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  contentContainer: {
    padding: 20,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 12,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 24,
  },
  linkButtonContainer: {
    width: '100%',
    maxWidth: 300,
  },
  header: {
    marginBottom: 24,
  },
  greeting: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
  },
  totalBalanceCard: {
    backgroundColor: '#4F46E5',
    borderRadius: 20,
    padding: 24,
    marginBottom: 32,
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 5,
  },
  totalLabel: {
    fontSize: 14,
    color: '#E0E7FF',
    marginBottom: 8,
  },
  totalAmount: {
    fontSize: 36,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 8,
  },
  accountCount: {
    fontSize: 14,
    color: '#C7D2FE',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 16,
  },
});
