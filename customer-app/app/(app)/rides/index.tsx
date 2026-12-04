import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EmptyState } from '../../../src/components/common/EmptyState';
import { Header } from '../../../src/components/common/Header';
import { RideCard } from '../../../src/components/rides/RideCard';
import { COLORS } from '../../../src/constants/colors';
import { BookingService } from '../../../src/services/booking.service';
import { styles } from '../../../src/styles/rides.styles';
import type { BookingStatus, BookingView } from '../../../src/types/booking.types';

type FilterType = 'ALL' | 'SCHEDULED' | 'COMPLETED' | 'CANCELLED';

const FILTER_TABS: { key: FilterType; label: string; status?: BookingStatus }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'SCHEDULED', label: 'Scheduled', status: 'SCHEDULED' },
  { key: 'COMPLETED', label: 'Completed', status: 'COMPLETED' },
  { key: 'CANCELLED', label: 'Cancelled', status: 'CANCELLED' },
];

export default function RidesHistoryScreen() {
  const [bookings, setBookings] = useState<BookingView[]>([]);
  const [filter, setFilter] = useState<FilterType>('ALL');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const selectedStatus = FILTER_TABS.find((t) => t.key === filter)?.status;

  const fetchBookings = useCallback(
    async (targetPage = 1, append = false) => {
      try {
        if (append) setLoadingMore(true);
        else setLoading(true);

        const res = await BookingService.listBookings({
          page: targetPage,
          limit: 20,
          ...(selectedStatus ? { status: selectedStatus } : {}),
        });

        setBookings((prev) => (append ? [...prev, ...res.items] : res.items));
        setPage(res.meta.page);
        setTotalPages(res.meta.totalPages);
      } catch {
        if (!append) setBookings([]);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [selectedStatus],
  );

  useFocusEffect(
    useCallback(() => {
      fetchBookings(1, false);
    }, [fetchBookings]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchBookings(1, false);
    setRefreshing(false);
  };

  const handleLoadMore = () => {
    if (loading || loadingMore || page >= totalPages) return;
    fetchBookings(page + 1, true);
  };

  return (
    <SafeAreaView style={styles.container}>
      <Header title="Your Bookings" />

      <View style={styles.filterBar}>
        {FILTER_TABS.map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.filterChip, filter === tab.key && styles.filterChipActive]}
            onPress={() => setFilter(tab.key)}
          >
            <Text
              style={[
                styles.filterText,
                filter === tab.key && styles.filterTextActive,
              ]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={bookings}
        keyExtractor={(item) => item.bookingId}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.4}
        renderItem={({ item }) => (
          <RideCard
            ride={item}
            onPress={() =>
              router.push({
                pathname: '/(app)/rides/[id]',
                params: { id: item.bookingId },
              })
            }
          />
        )}
        ListFooterComponent={
          loadingMore ? (
            <View style={{ paddingVertical: 16 }}>
              <ActivityIndicator size="small" color={COLORS.primary} />
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          !loading ? (
            <EmptyState
              icon="car-outline"
              title="No bookings found"
              subtitle={
                filter === 'ALL'
                  ? "You haven't booked any rides yet. Take your first trip today!"
                  : filter === 'SCHEDULED'
                  ? 'You have no upcoming scheduled rides.'
                  : `No ${filter.toLowerCase()} bookings found.`
              }
            />
          ) : undefined
        }
      />
    </SafeAreaView>
  );
}
