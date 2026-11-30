import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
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
import type { RideRatingInput, RiderToDriverTag } from '../../types/ride.types';
import { AppButton } from '../common/AppButton';
import { styles } from './RatingModal.styles';

export type RatingModalProps = {
  visible: boolean;
  onClose: () => void;
  driverName?: string;
  vehicleInfo?: string;
  driverRating?: number;
  onSubmit: (input: RideRatingInput) => Promise<void>;
  isLoading?: boolean;
};

type TagDefinition = {
  key: RiderToDriverTag;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
};

const POSITIVE_TAGS: TagDefinition[] = [
  { key: 'POLITE', label: 'Polite Driver', icon: 'happy-outline' },
  { key: 'CLEAN_CAR', label: 'Clean Car', icon: 'car-outline' },
  { key: 'SAFE_DRIVING', label: 'Safe Driving', icon: 'shield-checkmark-outline' },
  { key: 'GOOD_NAVIGATION', label: 'Good Route', icon: 'navigate-outline' },
  { key: 'ON_TIME', label: 'On Time', icon: 'time-outline' },
];

const NEGATIVE_TAGS: TagDefinition[] = [
  { key: 'RUDE', label: 'Rude Behavior', icon: 'sad-outline' },
  { key: 'UNSAFE_DRIVING', label: 'Unsafe Driving', icon: 'alert-circle-outline' },
  { key: 'DIRTY_CAR', label: 'Dirty Vehicle', icon: 'trash-outline' },
  { key: 'LONG_ROUTE', label: 'Took Long Route', icon: 'map-outline' },
];

const STAR_SENTIMENTS: Record<number, { text: string; color: string }> = {
  5: { text: 'Excellent Ride', color: '#16A34A' },
  4: { text: 'Good Experience', color: '#2563EB' },
  3: { text: 'Average Ride', color: '#D97706' },
  2: { text: 'Below Expectations', color: '#EA580C' },
  1: { text: 'Poor Experience', color: '#DC2626' },
};

const TIP_OPTIONS = [
  { label: 'No Tip', amountPaise: 0 },
  { label: '₹20', amountPaise: 2000 },
  { label: '₹50', amountPaise: 5000 },
  { label: '₹100', amountPaise: 10000 },
];

export const RatingModal: React.FC<RatingModalProps> = ({
  visible,
  onClose,
  driverName,
  vehicleInfo,
  driverRating,
  onSubmit,
  isLoading = false,
}) => {
  const [stars, setStars] = useState<number>(5);
  const [selectedTags, setSelectedTags] = useState<RiderToDriverTag[]>([]);
  const [comment, setComment] = useState<string>('');
  const [selectedTipPaise, setSelectedTipPaise] = useState<number>(0);

  const isPositive = stars >= 4;
  const currentTags = isPositive ? POSITIVE_TAGS : NEGATIVE_TAGS;
  const sentiment = STAR_SENTIMENTS[stars] || STAR_SENTIMENTS[5];

  const handleStarSelect = (newStars: number) => {
    setStars(newStars);
    // Reset selected tags if sentiment category flips
    if ((newStars >= 4 && !isPositive) || (newStars < 4 && isPositive)) {
      setSelectedTags([]);
      if (newStars < 4) {
        setSelectedTipPaise(0);
      }
    }
  };

  const toggleTag = (tagKey: RiderToDriverTag) => {
    setSelectedTags((prev) => {
      if (prev.includes(tagKey)) {
        return prev.filter((t) => t !== tagKey);
      }
      if (prev.length >= 5) {
        return prev; // Backend allows max 5 tags
      }
      return [...prev, tagKey];
    });
  };

  const handleSubmit = async () => {
    const trimmedComment = comment.trim();
    await onSubmit({
      stars,
      comment: trimmedComment ? trimmedComment.slice(0, 300) : undefined,
      tags: selectedTags.length > 0 ? selectedTags : undefined,
      tipPaise: isPositive && selectedTipPaise > 0 ? selectedTipPaise : undefined,
    });
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
              style={styles.modal}
            >
              <View style={styles.handleBar} />
              <ScrollView showsVerticalScrollIndicator={false}>
                {/* Driver Info Card */}
                {driverName ? (
                  <View style={styles.driverInfoCard}>
                    <View style={styles.driverAvatar}>
                      <Ionicons name="person" size={24} color={COLORS.primary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.driverName}>{driverName}</Text>
                      {vehicleInfo ? (
                        <Text style={styles.driverSub}>{vehicleInfo}</Text>
                      ) : null}
                    </View>
                    {driverRating ? (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                        <Ionicons name="star" size={14} color="#F59E0B" />
                        <Text style={{ fontSize: 13, fontWeight: '700', color: COLORS.text }}>
                          {driverRating.toFixed(1)}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                ) : null}

                <Text style={styles.title}>How was your ride?</Text>
                <Text style={[styles.sentimentText, { color: sentiment.color }]}>
                  {sentiment.text}
                </Text>

                {/* 5-star rating selector */}
                <View style={styles.starsRow}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <TouchableOpacity
                      key={star}
                      style={styles.starButton}
                      onPress={() => handleStarSelect(star)}
                      activeOpacity={0.7}
                    >
                      <Ionicons
                        name={star <= stars ? 'star' : 'star-outline'}
                        size={38}
                        color={star <= stars ? '#F59E0B' : COLORS.disabled}
                      />
                    </TouchableOpacity>
                  ))}
                </View>

                {/* Contextual Feedback Tags */}
                <Text style={styles.sectionTitle}>
                  {isPositive ? 'What went well?' : 'What can be improved?'}
                </Text>
                <View style={styles.tagsContainer}>
                  {currentTags.map((tag) => {
                    const active = selectedTags.includes(tag.key);
                    return (
                      <TouchableOpacity
                        key={tag.key}
                        style={[
                          styles.tagChip,
                          active &&
                            (isPositive
                              ? styles.tagChipActivePositive
                              : styles.tagChipActiveNegative),
                        ]}
                        onPress={() => toggleTag(tag.key)}
                        activeOpacity={0.7}
                      >
                        <Ionicons
                          name={tag.icon}
                          size={14}
                          color={
                            active
                              ? isPositive
                                ? COLORS.primary
                                : '#DC2626'
                              : COLORS.textSecondary
                          }
                        />
                        <Text
                          style={[
                            styles.tagText,
                            active &&
                              (isPositive
                                ? styles.tagTextActivePositive
                                : styles.tagTextActiveNegative),
                          ]}
                        >
                          {tag.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Optional Tip Selector (only on 4-5 star rides) */}
                {isPositive && (
                  <View style={styles.tipSection}>
                    <View style={styles.tipHeaderRow}>
                      <Ionicons name="heart-outline" size={16} color="#B45309" />
                      <Text style={styles.tipTitle}>
                        Add a tip for {driverName ? driverName.split(' ')[0] : 'the driver'}
                      </Text>
                    </View>
                    <View style={styles.tipChipsRow}>
                      {TIP_OPTIONS.map((tip) => {
                        const selected = selectedTipPaise === tip.amountPaise;
                        return (
                          <TouchableOpacity
                            key={tip.amountPaise}
                            style={[styles.tipChip, selected && styles.tipChipSelected]}
                            onPress={() => setSelectedTipPaise(tip.amountPaise)}
                            activeOpacity={0.7}
                          >
                            <Text
                              style={[
                                styles.tipChipText,
                                selected && styles.tipChipTextSelected,
                              ]}
                            >
                              {tip.label}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                    <Text style={styles.tipSubtext}>
                      100% of the tip goes directly to your driver.
                    </Text>
                  </View>
                )}

                {/* Comment Input */}
                <TextInput
                  style={styles.commentBox}
                  placeholder="Leave an optional compliment or note for the driver..."
                  placeholderTextColor={COLORS.disabled}
                  value={comment}
                  onChangeText={setComment}
                  maxLength={300}
                  multiline
                  numberOfLines={3}
                />
                <Text style={styles.charCountText}>
                  {comment.length}/300 characters
                </Text>

                {/* Action Buttons */}
                <View style={styles.btnRow}>
                  <View style={styles.btnFlex}>
                    <AppButton
                      title="Skip"
                      variant="outline"
                      onPress={onClose}
                      disabled={isLoading}
                    />
                  </View>
                  <View style={styles.btnFlex}>
                    <AppButton
                      title={
                        selectedTipPaise > 0
                          ? `Rate & Tip ${APP_CONFIG.currencySymbol}${(selectedTipPaise / 100).toFixed(0)}`
                          : 'Submit Review'
                      }
                      onPress={handleSubmit}
                      loading={isLoading}
                    />
                  </View>
                </View>
              </ScrollView>
            </KeyboardAvoidingView>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};
