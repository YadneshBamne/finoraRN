import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface Account {
  account_id: string;
  name: string;
  official_name?: string;
  type: string;
  subtype: string;
  balances: {
    current: number;
    available?: number;
    limit?: number;
  };
}

interface AccountCardProps {
  account: Account;
}

export default function AccountCard({ account }: AccountCardProps) {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const getAccountIcon = (type: string) => {
    switch (type) {
      case 'depository': return '💰';
      case 'credit': return '💳';
      case 'loan': return '🏠';
      case 'investment': return '📈';
      default: return '🏦';
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.icon}>{getAccountIcon(account.type)}</Text>
        <View style={styles.accountInfo}>
          <Text style={styles.accountName}>{account.name}</Text>
          <Text style={styles.accountType}>
            {account.subtype.replace('_', ' ').toUpperCase()}
          </Text>
        </View>
      </View>
      
      <View style={styles.balanceSection}>
        <Text style={styles.balanceLabel}>Current Balance</Text>
        <Text style={styles.balanceAmount}>
          {formatCurrency(account.balances.current)}
        </Text>
        
        {account.balances.available !== null && account.balances.available !== undefined && (
          <View style={styles.availableBalance}>
            <Text style={styles.availableLabel}>Available:</Text>
            <Text style={styles.availableAmount}>
              {formatCurrency(account.balances.available)}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  icon: {
    fontSize: 32,
    marginRight: 12,
  },
  accountInfo: {
    flex: 1,
  },
  accountName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  accountType: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  balanceSection: {
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingTop: 16,
  },
  balanceLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  balanceAmount: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 8,
  },
  availableBalance: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  availableLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginRight: 8,
  },
  availableAmount: {
    fontSize: 14,
    fontWeight: '600',
    color: '#10B981',
  },
});
