import React, { useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import TrackPlayer, { usePlaybackState, State } from 'react-native-track-player';
import { usePlayerStore } from '../store/playerStore';

const COLORS = {
  bg: '#1A1A2E',
  accent: '#7C3AED',
  accentLight: '#A78BFA',
  flac: '#059669',
  text: '#F8F8F8',
  textMuted: '#888',
  border: '#2A2A3A',
};

export default function MiniPlayer({ onPress }: { onPress: () => void }) {
  const { currentTrack } = usePlayerStore();
  const playbackState = usePlaybackState();

  const isPlaying =
    playbackState.state === State.Playing || playbackState.state === State.Buffering;
  const isBuffering = playbackState.state === State.Buffering;
  const isFlac = currentTrack?.extension === 'FLAC';

  const togglePlay = useCallback(async () => {
    if (isPlaying) {
      await TrackPlayer.pause();
    } else {
      await TrackPlayer.play();
    }
  }, [isPlaying]);

  const skipNext = useCallback(async () => {
    try { await TrackPlayer.skipToNext(); } catch { }
  }, []);

  if (!currentTrack) return null;

  return (
    <TouchableOpacity style={styles.container} onPress={onPress} activeOpacity={0.9}>
      <View style={styles.inner}>
        {/* Icono */}
        <View style={styles.icon}>
          <Text style={styles.iconText}>🎵</Text>
        </View>

        {/* Info */}
        <View style={styles.info}>
          <Text style={styles.title} numberOfLines={1}>
            {currentTrack.title}
          </Text>
          <View style={styles.metaRow}>
            {isFlac && (
              <View style={styles.flacBadge}>
                <Text style={styles.flacText}>FLAC</Text>
              </View>
            )}
            <Text style={styles.artist} numberOfLines={1}>
              {currentTrack.artist}
            </Text>
          </View>
        </View>

        {/* Controles */}
        <TouchableOpacity
          onPress={e => { e.stopPropagation(); togglePlay(); }}
          style={styles.btn}>
          {isBuffering ? (
            <ActivityIndicator size="small" color={COLORS.accentLight} />
          ) : (
            <Text style={styles.btnText}>{isPlaying ? '⏸' : '▶'}</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          onPress={e => { e.stopPropagation(); skipNext(); }}
          style={styles.btn}>
          <Text style={styles.btnText}>⏭</Text>
        </TouchableOpacity>
      </View>

      {/* Progress indicator */}
      <View style={styles.progressBar}>
        <View
          style={[
            styles.progressFill,
            { backgroundColor: isFlac ? COLORS.flac : COLORS.accent },
          ]}
        />
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.bg,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    elevation: 10,
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    paddingHorizontal: 16,
  },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: '#0D0D0D',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  iconText: { fontSize: 20 },
  info: { flex: 1, marginRight: 8 },
  title: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  metaRow: { flexDirection: 'row', alignItems: 'center', marginTop: 2, gap: 6 },
  flacBadge: {
    backgroundColor: COLORS.flac,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 3,
  },
  flacText: { color: '#fff', fontSize: 9, fontWeight: '700' },
  artist: { fontSize: 12, color: COLORS.textMuted, flex: 1 },
  btn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  btnText: { fontSize: 22, color: COLORS.text },
  progressBar: { height: 2, backgroundColor: '#2A2A3A' },
  progressFill: { height: 2, width: '40%' }, // visual estático (simplificado)
});
