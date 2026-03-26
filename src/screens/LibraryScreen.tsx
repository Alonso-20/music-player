import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  ActivityIndicator,
  ScrollView,
  RefreshControl,
  StatusBar,
} from 'react-native';
import TrackPlayer, { Capability } from 'react-native-track-player';
import { scanForMusic, requestStoragePermission, MusicFile } from '../services/MusicScanner';
import { usePlayerStore } from '../store/playerStore';

const EXTENSIONS = ['TODOS', 'FLAC', 'MP3', 'M4A', 'AAC', 'OGG', 'WAV'];

const COLORS = {
  bg: '#0D0D0D',
  surface: '#1A1A1A',
  card: '#1E1E2E',
  accent: '#7C3AED',
  accentLight: '#A78BFA',
  flac: '#059669',
  text: '#F8F8F8',
  textMuted: '#888',
  border: '#2A2A3A',
};

function formatSize(bytes: number): string {
  if (bytes > 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${(bytes / 1024).toFixed(0)} KB`;
}

function ExtBadge({ ext }: { ext: string }) {
  const isFlac = ext === 'FLAC';
  return (
    <View style={[styles.badge, { backgroundColor: isFlac ? COLORS.flac : COLORS.accent }]}>
      <Text style={styles.badgeText}>{ext}</Text>
    </View>
  );
}

function TrackItem({
  item,
  onPress,
  isActive,
}: {
  item: MusicFile;
  onPress: () => void;
  isActive: boolean;
}) {
  return (
    <TouchableOpacity
      style={[styles.trackItem, isActive && styles.trackItemActive]}
      onPress={onPress}
      activeOpacity={0.7}>
      <View style={styles.trackIcon}>
        <Text style={styles.trackIconText}>{isActive ? '▶' : '♪'}</Text>
      </View>
      <View style={styles.trackInfo}>
        <Text style={[styles.trackTitle, isActive && { color: COLORS.accentLight }]} numberOfLines={1}>
          {item.title}
        </Text>
        <Text style={styles.trackMeta} numberOfLines={1}>
          {item.artist} · {formatSize(item.size)}
        </Text>
      </View>
      <ExtBadge ext={item.extension} />
    </TouchableOpacity>
  );
}

export default function LibraryScreen({ navigation }: any) {
  const { library, currentTrack, searchQuery, filterExt, setLibrary, setCurrentTrack, setIsPlaying, setSearchQuery, setFilterExt } =
    usePlayerStore();
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [initialized, setInitialized] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);

  const setupPlayer = useCallback(async () => {
    try {
      await TrackPlayer.setupPlayer({ autoHandleInterruptions: true });
      await TrackPlayer.updateOptions({
        capabilities: [
          Capability.Play,
          Capability.Pause,
          Capability.SkipToNext,
          Capability.SkipToPrevious,
          Capability.Stop,
          Capability.SeekTo,
        ],
        compactCapabilities: [Capability.Play, Capability.Pause, Capability.SkipToNext],
      });
      setInitialized(true);
    } catch {
      setInitialized(true); // ya inicializado
    }
  }, []);

  const loadMusic = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    const hasPermission = await requestStoragePermission();
    if (!hasPermission) {
      setPermissionDenied(true);
      setLoading(false);
      setRefreshing(false);
      return;
    }

    const files = await scanForMusic();
    setLibrary(files);
    setLoading(false);
    setRefreshing(false);
  }, [setLibrary]);

  useEffect(() => {
    setupPlayer();
    loadMusic();
  }, [setupPlayer, loadMusic]);

  const playTrack = useCallback(
    async (track: MusicFile, index: number) => {
      if (!initialized) return;
      try {
        const filtered = getFiltered();
        await TrackPlayer.reset();
        await TrackPlayer.add(
          filtered.map(f => ({
            id: f.id,
            url: f.url,
            title: f.title,
            artist: f.artist,
            album: f.album,
          })),
        );
        await TrackPlayer.skip(index);
        await TrackPlayer.play();
        setCurrentTrack(track);
        setIsPlaying(true);
        navigation.navigate('Player');
      } catch (err) {
        console.error('Error reproduciendo:', err);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [initialized, library, searchQuery, filterExt, navigation],
  );

  function getFiltered(): MusicFile[] {
    let result = library;
    if (filterExt && filterExt !== 'TODOS') {
      result = result.filter(f => f.extension === filterExt);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(f => f.title.toLowerCase().includes(q) || f.artist.toLowerCase().includes(q));
    }
    return result;
  }

  const filtered = getFiltered();
  const flacCount = library.filter(f => f.extension === 'FLAC').length;

  if (permissionDenied) {
    return (
      <View style={styles.center}>
        <Text style={styles.emptyIcon}>🔒</Text>
        <Text style={styles.emptyTitle}>Permiso denegado</Text>
        <Text style={styles.emptySubtitle}>Habilita el acceso al almacenamiento en Ajustes</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Biblioteca</Text>
        <Text style={styles.headerSub}>
          {library.length} canciones · {flacCount} FLAC
        </Text>
      </View>

      {/* Búsqueda */}
      <View style={styles.searchRow}>
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar canciones..."
          placeholderTextColor={COLORS.textMuted}
          value={searchQuery}
          onChangeText={setSearchQuery}
          returnKeyType="search"
        />
      </View>

      {/* Filtros de formato */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterRow} contentContainerStyle={styles.filterContent}>
        {EXTENSIONS.map(ext => (
          <TouchableOpacity
            key={ext}
            style={[styles.filterChip, filterExt === ext || (!filterExt && ext === 'TODOS') ? styles.filterChipActive : null]}
            onPress={() => setFilterExt(ext === 'TODOS' ? null : ext)}>
            <Text style={[styles.filterChipText, filterExt === ext || (!filterExt && ext === 'TODOS') ? styles.filterChipTextActive : null]}>
              {ext}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Lista */}
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.accent} />
          <Text style={styles.loadingText}>Escaneando música...</Text>
        </View>
      ) : filtered.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyIcon}>🎵</Text>
          <Text style={styles.emptyTitle}>No se encontró música</Text>
          <Text style={styles.emptySubtitle}>
            {library.length === 0 ? 'Desliza hacia abajo para buscar' : 'Prueba con otro filtro'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={item => item.id}
          renderItem={({ item, index }) => (
            <TrackItem
              item={item}
              isActive={currentTrack?.id === item.id}
              onPress={() => playTrack(item, index)}
            />
          )}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => loadMusic(true)} tintColor={COLORS.accent} />
          }
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  header: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 8 },
  headerTitle: { fontSize: 28, fontWeight: '700', color: COLORS.text },
  headerSub: { fontSize: 13, color: COLORS.textMuted, marginTop: 2 },
  searchRow: { paddingHorizontal: 16, paddingVertical: 8 },
  searchInput: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    color: COLORS.text,
    fontSize: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterRow: { marginBottom: 4 },
  filterContent: { paddingHorizontal: 16, gap: 8 },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 8,
  },
  filterChipActive: { backgroundColor: COLORS.accent, borderColor: COLORS.accent },
  filterChipText: { color: COLORS.textMuted, fontWeight: '600', fontSize: 13 },
  filterChipTextActive: { color: '#fff' },
  listContent: { paddingHorizontal: 12, paddingBottom: 90 },
  trackItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 12,
    marginVertical: 4,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  trackItemActive: { borderColor: COLORS.accent, backgroundColor: '#1E1830' },
  trackIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.surface,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  trackIconText: { fontSize: 16 },
  trackInfo: { flex: 1, marginRight: 8 },
  trackTitle: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  trackMeta: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  badge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  badgeText: { fontSize: 10, fontWeight: '700', color: '#fff' },
  loadingText: { marginTop: 12, color: COLORS.textMuted, fontSize: 14 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: COLORS.text, textAlign: 'center' },
  emptySubtitle: { fontSize: 14, color: COLORS.textMuted, textAlign: 'center', marginTop: 6 },
});
