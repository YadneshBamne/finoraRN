import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { CONFIG } from '../../config';
import { agentAPI } from '../../services/api';

export default function InsightsScreen() {
  const [analysis, setAnalysis] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'spending' | 'risks' | 'savings'>('spending');

  useEffect(() => {
    fetchAnalysis();
  }, []);

  const fetchAnalysis = async () => {
    try {
      setLoading(true);
      const data = await agentAPI.runFullAnalysis(CONFIG.USER_ID);
      
      if (data.success) {
        setAnalysis(data.analysis);
      } else {
        Alert.alert('Error', 'Failed to fetch insights');
      }
    } catch (error: any) {
      console.error('Error fetching analysis:', error);
      Alert.alert('Error', error.message || 'Failed to fetch insights');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchAnalysis();
    setRefreshing(false);
  };

  const renderContent = () => {
    if (!analysis) return null;

    switch (activeTab) {
      case 'spending':
        return (
          <View style={styles.contentCard}>
            <Text style={styles.cardTitle}>💰 Spending Analysis</Text>
            <Text style={styles.cardContent}>
              {analysis.spending?.analysis || 'No spending data available'}
            </Text>
            {analysis.spending?.transactionCount > 0 && (
              <View style={styles.statBadge}>
                <Text style={styles.statText}>
                  {analysis.spending.transactionCount} transactions analyzed
                </Text>
              </View>
            )}
          </View>
        );

      case 'risks':
        return (
          <View>
            <View style={styles.contentCard}>
              <Text style={styles.cardTitle}>⚠️ Risk Assessment</Text>
              <Text style={styles.cardContent}>
                {analysis.risks?.aiInsights || 'No risk data available'}
              </Text>
            </View>

            {analysis.risks?.overdraftRisk?.hasRisk && (
              <View style={[styles.contentCard, styles.warningCard]}>
                <Text style={styles.warningTitle}>🚨 Overdraft Risk Detected</Text>
                <Text style={styles.warningText}>
                  Some accounts have low balances. Consider transferring funds.
                </Text>
              </View>
            )}

            {analysis.risks?.irregularIncome?.detected && (
              <View style={[styles.contentCard, styles.infoCard]}>
                <Text style={styles.infoTitle}>📊 Irregular Income Pattern</Text>
                <Text style={styles.infoText}>
                  {analysis.risks.irregularIncome.message}
                </Text>
              </View>
            )}

            {analysis.risks?.highSpendingCategories?.length > 0 && (
              <View style={styles.contentCard}>
                <Text style={styles.cardTitle}>High Spending Categories</Text>
                {analysis.risks.highSpendingCategories.map((cat: any, idx: number) => (
                  <View key={idx} style={styles.categoryItem}>
                    <Text style={styles.categoryName}>{cat.category}</Text>
                    <Text style={styles.categoryAmount}>
                      ${cat.amount.toFixed(2)} ({cat.percentage.toFixed(1)}%)
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        );

      case 'savings':
        return (
          <View>
            <View style={styles.contentCard}>
              <Text style={styles.cardTitle}>💎 Savings Recommendations</Text>
              <Text style={styles.cardContent}>
                {analysis.savings?.recommendations || 'No savings recommendations available'}
              </Text>
            </View>

            {analysis.savings?.potentialMonthlySavings > 0 && (
              <View style={[styles.contentCard, styles.successCard]}>
                <Text style={styles.successTitle}>🎯 Savings Potential</Text>
                <Text style={styles.savingsAmount}>
                  ${analysis.savings.potentialMonthlySavings.toFixed(2)}/month
                </Text>
                <Text style={styles.successText}>
                  You could save this much by optimizing your spending!
                </Text>
              </View>
            )}
          </View>
        );

      default:
        return null;
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.contentContainer}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        <View style={styles.header}>
          <Text style={styles.title}>AI Insights 🤖</Text>
          <Text style={styles.subtitle}>Personalized financial coaching</Text>
        </View>

        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'spending' && styles.tabActive]}
            onPress={() => setActiveTab('spending')}
          >
            <Text style={[styles.tabText, activeTab === 'spending' && styles.tabTextActive]}>
              Spending
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tab, activeTab === 'risks' && styles.tabActive]}
            onPress={() => setActiveTab('risks')}
          >
            <Text style={[styles.tabText, activeTab === 'risks' && styles.tabTextActive]}>
              Risks
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tab, activeTab === 'savings' && styles.tabActive]}
            onPress={() => setActiveTab('savings')}
          >
            <Text style={[styles.tabText, activeTab === 'savings' && styles.tabTextActive]}>
              Savings
            </Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#4F46E5" />
            <Text style={styles.loadingText}>Analyzing your finances...</Text>
          </View>
        ) : analysis ? (
          renderContent()
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🔍</Text>
            <Text style={styles.emptyText}>No insights available yet</Text>
            <TouchableOpacity style={styles.analyzeButton} onPress={fetchAnalysis}>
              <Text style={styles.analyzeButtonText}>Run Analysis</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </View>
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
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
  },
  tabContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 24,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#fff',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  tabActive: {
    backgroundColor: '#4F46E5',
    borderColor: '#4F46E5',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  tabTextActive: {
    color: '#fff',
  },
  contentCard: {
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
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 12,
  },
  cardContent: {
    fontSize: 15,
    color: '#4B5563',
    lineHeight: 24,
  },
  statBadge: {
    marginTop: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#EEF2FF',
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  statText: {
    fontSize: 12,
    color: '#4F46E5',
    fontWeight: '600',
  },
  warningCard: {
    backgroundColor: '#FEF2F2',
    borderLeftWidth: 4,
    borderLeftColor: '#EF4444',
  },
  warningTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#DC2626',
    marginBottom: 8,
  },
  warningText: {
    fontSize: 14,
    color: '#991B1B',
    lineHeight: 20,
  },
  infoCard: {
    backgroundColor: '#EFF6FF',
    borderLeftWidth: 4,
    borderLeftColor: '#3B82F6',
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E40AF',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#1E3A8A',
    lineHeight: 20,
  },
  successCard: {
    backgroundColor: '#F0FDF4',
    borderLeftWidth: 4,
    borderLeftColor: '#10B981',
  },
  successTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#059669',
    marginBottom: 8,
  },
  successText: {
    fontSize: 14,
    color: '#047857',
    lineHeight: 20,
  },
  savingsAmount: {
    fontSize: 32,
    fontWeight: '700',
    color: '#059669',
    marginBottom: 8,
  },
  categoryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  categoryName: {
    fontSize: 14,
    color: '#1F2937',
    fontWeight: '500',
  },
  categoryAmount: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '600',
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6B7280',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 16,
    color: '#6B7280',
    marginBottom: 24,
  },
  analyzeButton: {
    backgroundColor: '#4F46E5',
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 12,
  },
  analyzeButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
