import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { APP_CONFIG } from '../../constants/config';
import { COLORS } from '../../constants/colors';
import { PaymentService } from '../../services/payment.service';
import type { CustomerCashConfirmResult } from '../../types/payment.types';
import { AppButton } from '../common/AppButton';
import { styles } from './CashCollectionConfirmModal.styles';

export type CashCollectionConfirmModalProps = {
  visible: boolean;
  onClose: () => void;
  rideId: string;
  bookingId?: string;
  farePaise: number;
  driverName?: string;
  vehicleInfo?: string;
  onConfirmed: (result: CustomerCashConfirmResult) => void;
};

export const CashCollectionConfirmModal: React.FC<CashCollectionConfirmModalProps> = ({
  visible,
  onClose,
  rideId,
  farePaise,
  driverName,
  vehicleInfo,
  onConfirmed,
}) => {
  const [selectedMode, setSelectedMode] = useState<'EXACT' | 'OTHER'>('EXACT');
  const [customRupees, setCustomRupees] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);

  const exactRupees = (farePaise / 100).toFixed(2);

  const handleConfirm = async () => {
    let amountToConfirmPaise = farePaise;

    if (selectedMode === 'OTHER') {
      const parsed = parseFloat(customRupees);
      if (isNaN(parsed) || parsed <= 0) {
        Alert.alert('Invalid Amount', 'Please enter a valid amount you paid in cash.');
        return;
      }
      amountToConfirmPaise = Math.round(parsed * 100);
    }

    try {
      setLoading(true);
      const res = await PaymentService.confirmCustomerCash(rideId, amountToConfirmPaise);

      if (res.matchesFare) {
        Alert.alert(
          'Payment Confirmed',
          `Thank you! Your cash payment of ${APP_CONFIG.currencySymbol}${exactRupees} has been acknowledged.`,
        );
      } else {
        Alert.alert(
          'Difference Recorded',
          `You reported paying ${APP_CONFIG.currencySymbol}${(amountToConfirmPaise / 100).toFixed(2)} while the bill was ${APP_CONFIG.currencySymbol}${exactRupees}. Our support team will audit this trip.`,
        );
      }

      onConfirmed(res);
      onClose();
    } catch (err) {
      Alert.alert(
        'Confirmation Failed',
        err instanceof Error ? err.message : 'Could not acknowledge cash payment on server.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.modalOverlay}>
          <TouchableWithoutFeedback>
            <View style={styles.sheetContainer}>
              <View style={styles.handleBar} />

              {/* Header */}
              <View style={styles.header}>
                <View style={styles.headerTitleRow}>
                  <Ionicons name="cash-outline" size={22} color="#047857" />
                  <Text style={styles.headerTitle}>Cash Payment Receipt</Text>
                </View>
                <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                  <Ionicons name="close" size={22} color={COLORS.textSecondary} />
                </TouchableOpacity>
              </View>

              <ScrollView contentContainerStyle={styles.scrollContent}>
                {/* Driver / Ride Info */}
                {(driverName || vehicleInfo) && (
                  <View style={styles.rideInfoCard}>
                    <View style={styles.driverRow}>
                      <View style={styles.driverAvatar}>
                        <Ionicons name="person" size={20} color={COLORS.primary} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.driverName}>{driverName || 'Your Driver'}</Text>
                        {vehicleInfo ? (
                          <Text style={styles.driverSub}>{vehicleInfo}</Text>
                        ) : null}
                      </View>
                    </View>
                  </View>
                )}

                {/* Hero Bill Amount */}
                <View style={styles.heroFareCard}>
                  <Text style={styles.heroFareLabel}>Total Trip Bill</Text>
                  <Text style={styles.heroFareAmount}>
                    {APP_CONFIG.currencySymbol}{exactRupees}
                  </Text>
                  <Text style={styles.heroFareSubtext}>
                    Payable in cash directly to the driver
                  </Text>
                </View>

                {/* Option Selection */}
                <Text style={styles.sectionTitle}>Confirm Amount Handed Over</Text>

                <View style={styles.optionsContainer}>
                  {/* Mode 1: Exact Bill */}
                  <TouchableOpacity
                    style={[
                      styles.optionCard,
                      selectedMode === 'EXACT' && styles.optionCardSelected,
                    ]}
                    onPress={() => setSelectedMode('EXACT')}
                    activeOpacity={0.7}
                  >
                    <View
                      style={[
                        styles.radioCircle,
                        selectedMode === 'EXACT' && styles.radioCircleSelected,
                      ]}
                    >
                      {selectedMode === 'EXACT' && <View style={styles.radioDot} />}
                    </View>
                    <View style={styles.optionContent}>
                      <Text style={styles.optionTitle}>
                        I paid the exact bill ({APP_CONFIG.currencySymbol}{exactRupees})
                      </Text>
                      <Text style={styles.optionSub}>
                        Driver received full cash without issue
                      </Text>
                    </View>
                    <Ionicons name="checkmark-circle" size={20} color="#047857" />
                  </TouchableOpacity>

                  {/* Mode 2: Other Amount */}
                  <TouchableOpacity
                    style={[
                      styles.optionCard,
                      selectedMode === 'OTHER' && styles.optionCardSelected,
                    ]}
                    onPress={() => setSelectedMode('OTHER')}
                    activeOpacity={0.7}
                  >
                    <View
                      style={[
                        styles.radioCircle,
                        selectedMode === 'OTHER' && styles.radioCircleSelected,
                      ]}
                    >
                      {selectedMode === 'OTHER' && <View style={styles.radioDot} />}
                    </View>
                    <View style={styles.optionContent}>
                      <Text style={styles.optionTitle}>I paid a different amount</Text>
                      <Text style={styles.optionSub}>
                        Short change, round off, or driver requested more
                      </Text>
                    </View>
                  </TouchableOpacity>

                  {selectedMode === 'OTHER' && (
                    <View style={styles.customInputContainer}>
                      <Text style={styles.customInputLabel}>
                        Enter exact cash handed to driver
                      </Text>
                      <View style={styles.customInputRow}>
                        <Text style={styles.currencySymbolText}>
                          {APP_CONFIG.currencySymbol}
                        </Text>
                        <TextInput
                          style={styles.customAmountInput}
                          keyboardType="decimal-pad"
                          placeholder="e.g. 300"
                          placeholderTextColor={COLORS.disabled}
                          value={customRupees}
                          onChangeText={setCustomRupees}
                          autoFocus
                        />
                      </View>
                      <View style={styles.disputeNoticeBox}>
                        <Ionicons name="information-circle-outline" size={16} color="#92400E" />
                        <Text style={styles.disputeNoticeText}>
                          Discrepancies will be flagged for review by our operations team. You will not be charged extra.
                        </Text>
                      </View>
                    </View>
                  )}
                </View>

                {/* Footer security note */}
                <View style={styles.infoFooter}>
                  <Ionicons name="shield-checkmark-outline" size={14} color={COLORS.textSecondary} />
                  <Text style={styles.infoFooterText}>
                    Acknowledging cash protects your rider account rating.
                  </Text>
                </View>
              </ScrollView>

              {/* Action */}
              <View style={styles.actionContainer}>
                <AppButton
                  title={loading ? 'Confirming...' : 'Acknowledge Cash Paid'}
                  onPress={handleConfirm}
                  disabled={loading}
                />
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};
