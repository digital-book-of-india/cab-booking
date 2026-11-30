import React from 'react';
import {
  Modal,
  ScrollView,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { APP_CONFIG } from '../../constants/config';
import { COLORS } from '../../constants/colors';
import type { FareBreakdown } from '../../types/ride.types';
import { AppButton } from '../common/AppButton';
import { styles } from './FareBreakdownModal.styles';

export type FareBreakdownModalProps = {
  visible: boolean;
  onClose: () => void;
  breakdown: FareBreakdown;
  paymentMethod?: string;
  paymentStatus?: string;
  rideId?: string;
  bookingId?: string;
  driverName?: string;
  customerCashConfirmed?: boolean;
  confirmedCashPaise?: number;
  onOpenCashConfirm?: () => void;
  onPayDues?: () => void;
  onPayOnline?: () => void;
  onViewReceipt?: () => void;
};

export const FareBreakdownModal: React.FC<FareBreakdownModalProps> = ({
  visible,
  onClose,
  breakdown,
  paymentMethod = 'CASH',
  paymentStatus = 'PAID',
  customerCashConfirmed = false,
  confirmedCashPaise,
  onOpenCashConfirm,
  onPayDues,
  onPayOnline,
  onViewReceipt,
}) => {
  const isPaid = paymentStatus === 'PAID' || paymentStatus === 'COMPLETED';
  const isDue = paymentStatus === 'DUE' || paymentStatus === 'FAILED' || paymentStatus === 'UNPAID';
  const isCash = paymentMethod.toUpperCase().includes('CASH');

  const totalRupees = (breakdown.totalFarePaise / 100).toFixed(2);
  const baseRupees = (breakdown.baseFarePaise / 100).toFixed(2);
  const distanceRupees = ((breakdown.distanceFarePaise ?? 0) / 100).toFixed(2);
  const timeRupees = (((breakdown.timeFarePaise ?? 0) + (breakdown.waitingFarePaise ?? 0)) / 100).toFixed(2);
  const taxRupees = ((breakdown.taxPaise ?? 0) / 100).toFixed(2);
  const discountRupees = breakdown.couponDiscountPaise ? (breakdown.couponDiscountPaise / 100).toFixed(2) : null;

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
                  <Ionicons name="receipt-outline" size={22} color={COLORS.primary} />
                  <Text style={styles.headerTitle}>Fare Breakdown</Text>
                </View>
                <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                  <Ionicons name="close" size={22} color={COLORS.textSecondary} />
                </TouchableOpacity>
              </View>

              <ScrollView contentContainerStyle={styles.scrollContent}>
                {/* Hero Total Card */}
                <View style={styles.heroCard}>
                  <Text style={styles.heroLabel}>Total Trip Fare</Text>
                  <Text style={styles.heroAmount}>
                    {APP_CONFIG.currencySymbol}{totalRupees}
                  </Text>
                  <View style={styles.badgeRow}>
                    <View style={styles.methodBadge}>
                      <Ionicons
                        name={isCash ? 'cash-outline' : 'card-outline'}
                        size={14}
                        color={COLORS.primary}
                      />
                      <Text style={styles.methodBadgeText}>
                        {isCash ? 'Cash Payment' : paymentMethod}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.statusBadge,
                        isPaid ? styles.statusBadgePaid : styles.statusBadgeDue,
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusBadgeText,
                          { color: isPaid ? '#047857' : '#B91C1C' },
                        ]}
                      >
                        {isPaid ? 'PAID' : isDue ? 'PAYMENT DUE' : paymentStatus}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Cash Confirmation Status (if cash ride) */}
                {isCash && (
                  <View
                    style={[
                      styles.cashStatusBox,
                      customerCashConfirmed
                        ? styles.cashStatusBoxConfirmed
                        : styles.cashStatusBoxPending,
                    ]}
                  >
                    <View style={styles.cashStatusRow}>
                      <Ionicons
                        name={customerCashConfirmed ? 'checkmark-circle' : 'time-outline'}
                        size={24}
                        color={customerCashConfirmed ? '#047857' : '#D97706'}
                      />
                      <View style={styles.cashStatusContent}>
                        <Text style={styles.cashStatusTitle}>
                          {customerCashConfirmed
                            ? 'Cash Payment Acknowledged'
                            : 'Cash Handed to Driver'}
                        </Text>
                        <Text style={styles.cashStatusSub}>
                          {customerCashConfirmed
                            ? `Confirmed cash amount of ${APP_CONFIG.currencySymbol}${((confirmedCashPaise ?? breakdown.totalFarePaise) / 100).toFixed(2)}`
                            : 'Please confirm the cash amount you handed to the driver.'}
                        </Text>
                      </View>
                      {!customerCashConfirmed && onOpenCashConfirm && (
                        <TouchableOpacity
                          onPress={onOpenCashConfirm}
                          style={{
                            backgroundColor: '#047857',
                            paddingHorizontal: 12,
                            paddingVertical: 6,
                            borderRadius: 8,
                          }}
                        >
                          <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700' }}>
                            Confirm
                          </Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                )}

                {/* Itemized Table */}
                <Text style={styles.sectionTitle}>Itemized Charges</Text>
                <View style={styles.breakdownCard}>
                  {/* Base Fare */}
                  <View style={styles.breakdownRow}>
                    <Text style={styles.breakdownLabel}>Base Fare</Text>
                    <Text style={styles.breakdownValue}>
                      {APP_CONFIG.currencySymbol}{baseRupees}
                    </Text>
                  </View>

                  {/* Distance Fare */}
                  {breakdown.distanceFarePaise > 0 && (
                    <>
                      <View style={styles.divider} />
                      <View style={styles.breakdownRow}>
                        <Text style={styles.breakdownLabel}>Distance Charge</Text>
                        <Text style={styles.breakdownValue}>
                          {APP_CONFIG.currencySymbol}{distanceRupees}
                        </Text>
                      </View>
                    </>
                  )}

                  {/* Time & Waiting Fare */}
                  {(breakdown.timeFarePaise > 0 || (breakdown.waitingFarePaise ?? 0) > 0) && (
                    <>
                      <View style={styles.divider} />
                      <View style={styles.breakdownRow}>
                        <Text style={styles.breakdownLabel}>Time & Waiting</Text>
                        <Text style={styles.breakdownValue}>
                          {APP_CONFIG.currencySymbol}{timeRupees}
                        </Text>
                      </View>
                    </>
                  )}

                  {/* Taxes & GST */}
                  {breakdown.taxPaise > 0 && (
                    <>
                      <View style={styles.divider} />
                      <View style={styles.breakdownRow}>
                        <Text style={styles.breakdownLabel}>Taxes & GST</Text>
                        <Text style={styles.breakdownValue}>
                          {APP_CONFIG.currencySymbol}{taxRupees}
                        </Text>
                      </View>
                    </>
                  )}

                  {/* Promo Discount */}
                  {discountRupees && (
                    <>
                      <View style={styles.divider} />
                      <View style={styles.breakdownRow}>
                        <Text style={styles.discountLabel}>Promo Discount</Text>
                        <Text style={styles.discountValue}>
                          - {APP_CONFIG.currencySymbol}{discountRupees}
                        </Text>
                      </View>
                    </>
                  )}

                  <View style={styles.dashedDivider} />

                  {/* Total */}
                  <View style={styles.totalRow}>
                    <Text style={styles.totalLabel}>Total Fare Paid</Text>
                    <Text style={styles.totalValue}>
                      {APP_CONFIG.currencySymbol}{totalRupees}
                    </Text>
                  </View>
                </View>
              </ScrollView>

              {/* Actions */}
              <View style={styles.actionContainer}>
                {isDue && (
                  <AppButton
                    title="Pay Online via Razorpay"
                    onPress={() => {
                      onClose();
                      if (onPayOnline) onPayOnline();
                      else if (onPayDues) onPayDues();
                    }}
                  />
                )}

                {onViewReceipt && (
                  <AppButton
                    title="View Tax Invoice Receipt"
                    variant="outline"
                    onPress={() => {
                      onClose();
                      onViewReceipt();
                    }}
                  />
                )}
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};
