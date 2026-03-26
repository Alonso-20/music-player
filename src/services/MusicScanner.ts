import RNFS from 'react-native-fs';
import { PermissionsAndroid, Platform } from 'react-native';

export interface MusicFile {
  id: string;
  url: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  path: string;
  size: number;
  extension: string;
}

const MUSIC_EXTENSIONS = ['.flac', '.mp3', '.m4a', '.aac', '.ogg', '.wav', '.opus', '.wma'];

const SEARCH_DIRS = [
  RNFS.ExternalStorageDirectoryPath,
  `${RNFS.ExternalStorageDirectoryPath}/Music`,
  `${RNFS.ExternalStorageDirectoryPath}/Download`,
  `${RNFS.ExternalStorageDirectoryPath}/Downloads`,
  `${RNFS.ExternalStorageDirectoryPath}/Música`,
  `${RNFS.ExternalStorageDirectoryPath}/FLAC`,
  `${RNFS.ExternalStorageDirectoryPath}/Audios`,
];

export async function requestStoragePermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;

  try {
    if (Platform.Version >= 33) {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.READ_MEDIA_AUDIO,
        {
          title: 'Permiso de acceso a audio',
          message: 'La app necesita acceder a tus archivos de música',
          buttonNeutral: 'Preguntarme después',
          buttonNegative: 'Cancelar',
          buttonPositive: 'Aceptar',
        },
      );
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    } else {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
        {
          title: 'Permiso de almacenamiento',
          message: 'La app necesita acceder a tus archivos de música',
          buttonNeutral: 'Preguntarme después',
          buttonNegative: 'Cancelar',
          buttonPositive: 'Aceptar',
        },
      );
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    }
  } catch (err) {
    console.warn('Error pidiendo permisos:', err);
    return false;
  }
}

function isMusicFile(filename: string): boolean {
  const lower = filename.toLowerCase();
  return MUSIC_EXTENSIONS.some(ext => lower.endsWith(ext));
}

function getExtension(filename: string): string {
  const match = filename.match(/\.([^.]+)$/);
  return match ? match[1].toUpperCase() : '';
}

function parseTitleFromFilename(filename: string): string {
  return filename.replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' ');
}

async function scanDirectory(dirPath: string, results: MusicFile[]): Promise<void> {
  try {
    const items = await RNFS.readDir(dirPath);
    const promises: Promise<void>[] = [];

    for (const item of items) {
      if (item.isDirectory()) {
        // Evitar carpetas del sistema y ocultas
        const name = item.name;
        if (!name.startsWith('.') && name !== 'Android' && name !== 'data') {
          promises.push(scanDirectory(item.path, results));
        }
      } else if (item.isFile() && isMusicFile(item.name)) {
        const file: MusicFile = {
          id: item.path,
          url: `file://${item.path}`,
          title: parseTitleFromFilename(item.name),
          artist: 'Artista desconocido',
          album: 'Álbum desconocido',
          duration: 0,
          path: item.path,
          size: item.size,
          extension: getExtension(item.name),
        };
        results.push(file);
      }
    }

    await Promise.allSettled(promises);
  } catch {
    // Directorio no accesible, ignorar
  }
}

export async function scanForMusic(): Promise<MusicFile[]> {
  const results: MusicFile[] = [];
  const promises = SEARCH_DIRS.map(dir => scanDirectory(dir, results));
  await Promise.allSettled(promises);

  // Eliminar duplicados por ruta
  const seen = new Set<string>();
  const unique = results.filter(f => {
    if (seen.has(f.path)) return false;
    seen.add(f.path);
    return true;
  });

  // Ordenar: primero FLAC, luego por título
  return unique.sort((a, b) => {
    if (a.extension === 'FLAC' && b.extension !== 'FLAC') return -1;
    if (a.extension !== 'FLAC' && b.extension === 'FLAC') return 1;
    return a.title.localeCompare(b.title);
  });
}
