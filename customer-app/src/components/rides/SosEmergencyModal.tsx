import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Modal,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafetyService } from '../../services/safety.service';
import { styles } from './SosEmergencyModal.styles';

interface SosEmergencyModalProps {
  visible: boolean;
  rideId: string;
  onClose: () => void;
}

export const SosEmergencyModal: React.FC<SosEmergencyModalProps> = ({
  visible,
  rideId,
  onClose,
}) => {
  const [triggering, setTriggering] = useState(false);
  const [sosSent, setSosSent] = useState(false);

  const handleDialPolice = () => {
    Linking.openURL('tel:112').catch(() => {
      Alert.alert('Emergency Call', 'Unable to open dialer. Please dial 112 directly.');
    });
  };

  const handleTriggerSosAlert = async () => {
    if (triggering || sosSent) return;
    try {
      setTriggering(true);
      await SafetyService.triggerSos(rideId, 'Emergency alert triggered by customer from live tracking screen.');
      setSosSent(true);
      Alert.alert(
        'SOS Escalated',
        'Our 24x7 Safety & Ops Control Desk has been alerted. Your live ride tracking coordinates have been shared with safety authorities.',
      );
    } catch (err) {
      Alert.alert('SOS Error', err instanceof Error ? err.message : 'Could not trigger SOS incident');
    } finally {
      setTriggering(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modalContent}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.sosIconBadge}>
              <Ionicons name="shield-half" size={26} color="#DC2626" />
            </View>
            <View>
              <Text style={styles.title}>Safety & Emergency SOS</Text>
            </View>
          </View>

          <Text style={styles.subtitle}>
            If you feel unsafe or are in an emergency, immediate help is available. Choose an option below:
          </Text>

          {/* 1. Direct Emergency 112 Dialer */}
          <View style={styles.dialerCard}>
            <View style={styles.dialerLeft}>
              <Ionicons name="call" size={28} color="#FFFFFF" />
              <View>
                <Text style={styles.dialerTitle}>Emergency Services (112)</Text>
                <Text style={styles.dialerSub}>Direct call to national helpline</Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.callBtn}
              onPress={handleDialPolice}
              activeOpacity={0.8}
            >
              <Text style={styles.callBtnText}>Call 112</Text>
            </TouchableOpacity>
          </View>

          {/* 2. Ops Escalation Trigger */}
          <TouchableOpacity
            style={[
              styles.triggerSosBtn,
              sosSent && { backgroundColor: '#DCFCE7', borderColor: '#BBF7D0' },
            ]}
            onPress={handleTriggerSosAlert}
            disabled={triggering || sosSent}
            activeOpacity={0.8}
          >
            {triggering ? (
              <ActivityIndicator size="small" color="#DC2626" />
            ) : sosSent ? (
              <>
                <Text style={[styles.triggerSosTitle, { color: '#16A34A' }]}>
                  ✓ SOS Alert Active
                </Text>
                <Text style={[styles.triggerSosDesc, { color: '#15803D' }]}>
                  Ops safety responders are monitoring this ride.
                </Text>
              </>
            ) : (
              <>
                <Text style={styles.triggerSosTitle}>
                  🚨 Alert Safety Control Room
                </Text>
                <Text style={styles.triggerSosDesc}>
                  Instantly transmits your current GPS coordinates, vehicle details, and route progress to our safety team.
                </Text>
              </>
            )}
          </TouchableOpacity>

          {/* Dismiss button */}
          <TouchableOpacity
            style={styles.dismissBtn}
            onPress={onClose}
            activeOpacity={0.7}
          >
            <Text style={styles.dismissBtnText}>Close</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};
