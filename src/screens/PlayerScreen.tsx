import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Dimensions,
} from 'react-native';
import TrackPlayer, {
  useProgress,
  usePlaybackState,
  State,
  RepeatMode,
} from 'react-native-track-player';
import { usePlayerStore } from '../store/playerStore';

const { width } = Dimensions.get('window');

const COLORS = {
  bg: '#0D0D0D',
  surface: '#1A1A1A',
  accent: '#7C3AED',
  accentLight: '#A78BFA',
  flac: '#059669',
  text: '#F8F8F8',
  textMuted: '#888',
  border: '#2A2A3A',
};

function formatTime(secs: number): string {
  const s = Math.floor(secs);
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${sec.toString().padStart(2, '0')}`;
}

function ProgressBar({ position, duration }: { position: number; duration: number }) {
  const progress = duration > 0 ? position / duration : 0;
  return (
    <View style={styles.progressContainer}>
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${Math.min(progress * 100, 100)}%` }]} />
        <View
          style={[
            styles.progressThumb,
            { left: `${Math.min(progress * 100, 100)}%` },
          ]}
        />
      </View>
      <View style={styles.progressLabels}>
        <Text style={styles.progressTime}>{formatTime(position)}</Text>
        <Text style={styles.progressTime}>{formatTime(duration)}</Text>
      </View>
    </View>
  );
}

export default function PlayerScreen({ navigation }: any) {
  const { currentTrack, library } = usePlayerStore();
  const { position, duration } = useProgress();
  const playbackState = usePlaybackState();
  const [repeatMode, setRepeatMode] = useState<RepeatMode>(RepeatMode.Off);
  const [shuffle, setShuffle] = useState(false);

  const isPlaying =
    playbackState.state === State.Playing || playbackState.state === State.Buffering;

  useEffect(() => {
    // Sincronizar currentTrack con el track activo del player
    const sub = TrackPlayer.addEventListener
      ? undefined
      : undefined;
    return () => {
      if (sub && typeof (sub as any).remove === 'function') (sub as any).remove();
    };
  }, []);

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

  const skipPrev = useCallback(async () => {
    try { await TrackPlayer.skipToPrevious(); } catch { }
  }, []);

  const cycleRepeat = useCallback(async () => {
    const next =
      repeatMode === RepeatMode.Off
        ? RepeatMode.Track
        : repeatMode === RepeatMode.Track
        ? RepeatMode.Queue
        : RepeatMode.Off;
    setRepeatMode(next);
    await TrackPlayer.setRepeatMode(next);
  }, [repeatMode]);

  const repeatIcon =
    repeatMode === RepeatMode.Track ? '🔂' : repeatMode === RepeatMode.Queue ? '🔁' : '↩️';

  const ext = currentTrack?.extension ?? '';
  const isFlac = ext === 'FLAC';

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />

      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backText}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.topTitle}>Reproduciendo</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Artwork Placeholder */}
      <View style={styles.artworkContainer}>
        <View style={styles.artwork}>
          <Text style={styles.artworkIcon}>🎵</Text>
          {isFlac && (
            <View style={styles.flacBadge}>
              <Text style={styles.flacBadgeText}>FLAC</Text>
            </View>
          )}
        </View>
      </View>

      {/* Track Info */}
      <View style={styles.trackInfo}>
        <Text style={styles.trackTitle} numberOfLines={2}>
          {currentTrack?.title ?? 'Sin título'}
        </Text>
        <Text style={styles.trackArtist} numberOfLines={1}>
          {currentTrack?.artist ?? 'Artista desconocido'}
        </Text>
        <View style={styles.metaRow}>
          <View style={[styles.extBadge, { backgroundColor: isFlac ? COLORS.flac : COLORS.accent }]}>
            <Text style={styles.extBadgeText}>{ext || '?'}</Text>
          </View>
          <Text style={styles.metaText}>
            {currentTrack ? `${(currentTrack.size / 1024 / 1024).toFixed(1)} MB` : ''}
          </Text>
        </View>
      </View>

      {/* Barra de progreso */}
      <ProgressBar position={position} duration={duration} />

      {/* Controles */}
      <View style={styles.controls}>
        {/* Shuffle */}
        <TouchableOpacity onPress={() => setShuffle(s => !s)} style={styles.sideBtn}>
          <Text style={[styles.sideBtnText, shuffle && { color: COLORS.accentLight }]}>🔀</Text>
        </TouchableOpacity>

        {/* Anterior */}
        <TouchableOpacity onPress={skipPrev} style={styles.skipBtn}>
          <Text style={styles.skipBtnText}>⏮</Text>
        </TouchableOpacity>

        {/* Play/Pause */}
        <TouchableOpacity onPress={togglePlay} style={styles.playBtn}>
          <Text style={styles.playBtnText}>{isPlaying ? '⏸' : '▶'}</Text>
        </TouchableOpacity>

        {/* Siguiente */}
        <TouchableOpacity onPress={skipNext} style={styles.skipBtn}>
          <Text style={styles.skipBtnText}>⏭</Text>
        </TouchableOpacity>

        {/* Repeat */}
        <TouchableOpacity onPress={cycleRepeat} style={styles.sideBtn}>
          <Text style={[styles.sideBtnText, repeatMode !== RepeatMode.Off && { color: COLORS.accentLight }]}>
            {repeatIcon}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Playlist info */}
      <View style={styles.queueInfo}>
        <Text style={styles.queueText}>{library.length} canciones en cola</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  backBtn: { width: 40, height: 40, justifyContent: 'center' },
  backText: { fontSize: 32, color: COLORS.text, lineHeight: 36 },
  topTitle: { fontSize: 15, fontWeight: '600', color: COLORS.textMuted },
  artworkContainer: { alignItems: 'center', paddingVertical: 32 },
  artwork: {
    width: width * 0.72,
    height: width * 0.72,
    borderRadius: 20,
    backgroundColor: COLORS.surface,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    elevation: 10,
    shadowColor: COLORS.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
  },
  artworkIcon: { fontSize: 72 },
  flacBadge: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    backgroundColor: COLORS.flac,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  flacBadgeText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  trackInfo: { paddingHorizontal: 28, marginBottom: 20 },
  trackTitle: { fontSize: 22, fontWeight: '700', color: COLORS.text, marginBottom: 6 },
  trackArtist: { fontSize: 16, color: COLORS.textMuted, marginBottom: 10 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  extBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  extBadgeText: { color: '#fff', fontWeight: '700', fontSize: 11 },
  metaText: { color: COLORS.textMuted, fontSize: 13 },
  progressContainer: { paddingHorizontal: 28, marginBottom: 24 },
  progressTrack: {
    height: 4,
    backgroundColor: COLORS.surface,
    borderRadius: 2,
    position: 'relative',
    marginBottom: 8,
  },
  progressFill: {
    height: 4,
    backgroundColor: COLORS.accent,
    borderRadius: 2,
    position: 'absolute',
    top: 0,
    left: 0,
  },
  progressThumb: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: COLORS.accentLight,
    position: 'absolute',
    top: -5,
    marginLeft: -7,
  },
  progressLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  progressTime: { fontSize: 12, color: COLORS.textMuted },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 16,
    marginBottom: 20,
  },
  sideBtn: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
  sideBtnText: { fontSize: 22, color: COLORS.textMuted },
  skipBtn: { width: 52, height: 52, justifyContent: 'center', alignItems: 'center' },
  skipBtnText: { fontSize: 32, color: COLORS.text },
  playBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.accent,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: COLORS.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
  },
  playBtnText: { fontSize: 28, color: '#fff' },
  queueInfo: { alignItems: 'center' },
  queueText: { color: COLORS.textMuted, fontSize: 13 },
});
