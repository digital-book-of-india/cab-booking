import React, { useState } from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';
import { styles } from '../../styles/home/BookingOptionsCard.styles';

export type BookingOptionsCardProps = {
  notes: string;
  onChangeNotes: (value: string) => void;
  contactName: string;
  onChangeContactName: (value: string) => void;
  contactPhone: string;
  onChangeContactPhone: (value: string) => void;
};

export const BookingOptionsCard: React.FC<BookingOptionsCardProps> = ({
  notes,
  onChangeNotes,
  contactName,
  onChangeContactName,
  contactPhone,
  onChangeContactPhone,
}) => {
  const [expanded, setExpanded] = useState(false);

  const hasDetails = Boolean(
    notes.trim() || contactName.trim() || contactPhone.trim(),
  );

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.headerRow}
        onPress={() => setExpanded((prev) => !prev)}
        activeOpacity={0.75}
      >
        <View style={styles.headerLeft}>
          <Ionicons
            name="chatbox-ellipses-outline"
            size={18}
            color={hasDetails ? COLORS.primary : COLORS.textSecondary}
          />
          <View>
            <Text style={styles.headerTitle}>Pickup Contact & Driver Note</Text>
            <Text style={styles.headerSub}>
              {hasDetails ? 'Details added' : 'Optional note or booking for someone else'}
            </Text>
          </View>
        </View>
        <Ionicons
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={18}
          color={COLORS.textSecondary}
        />
      </TouchableOpacity>

      {expanded ? (
        <View style={styles.body}>
          <View>
            <Text style={styles.fieldLabel}>Note for driver (optional)</Text>
            <TextInput
              style={styles.input}
              value={notes}
              onChangeText={onChangeNotes}
              placeholder="e.g. Waiting near Gate 2"
              placeholderTextColor={COLORS.textSecondary}
              maxLength={300}
            />
          </View>

          <View style={styles.row}>
            <View style={styles.halfCol}>
              <Text style={styles.fieldLabel}>Rider name (optional)</Text>
              <TextInput
                style={styles.input}
                value={contactName}
                onChangeText={onChangeContactName}
                placeholder="Contact name"
                placeholderTextColor={COLORS.textSecondary}
                maxLength={100}
              />
            </View>
            <View style={styles.halfCol}>
              <Text style={styles.fieldLabel}>Rider phone (optional)</Text>
              <TextInput
                style={styles.input}
                value={contactPhone}
                onChangeText={onChangeContactPhone}
                placeholder="+91..."
                placeholderTextColor={COLORS.textSecondary}
                keyboardType="phone-pad"
                maxLength={20}
              />
            </View>
          </View>
        </View>
      ) : null}
    </View>
  );
};
