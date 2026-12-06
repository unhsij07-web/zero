import {keepLocalCopy} from '@react-native-documents/picker';
import RNFS from 'react-native-fs';
import {nanoid} from 'nanoid';
import {createMmkvPreference, optionalString} from './mmkvPreference';

export const profilePhotoPreference = createMmkvPreference<string | null>('profilePhotoUri', optionalString, null);

export const storeProfilePhoto = async (uri: string, name: string | null): Promise<string> => {
  const extension = name?.match(/\.([a-zA-Z0-9]{1,8})$/)?.[1]?.toLowerCase() ?? 'jpg';
  const [copy] = await keepLocalCopy({
    files: [{uri, fileName: `profile-photo-${nanoid(12)}.${extension}`}],
    destination: 'documentDirectory',
  });
  if (copy?.status !== 'success') {
    throw new Error(
      copy?.status === 'error'
        ? `Could not store the selected profile photo: ${copy.copyError}`
        : 'Could not store the selected profile photo',
    );
  }
  return copy.localUri;
};

const getStoredPhotoPath = (uri: string): string => {
  const path = decodeURI(uri.startsWith('file://') ? uri.slice('file://'.length) : uri);
  const documentPrefix = `${RNFS.DocumentDirectoryPath}/profile-photo-`;
  if (!path.startsWith(documentPrefix)) {
    throw new Error('Refusing to remove a profile photo outside app storage');
  }
  return path;
};

export const removeStoredProfilePhoto = async (uri: string): Promise<void> => {
  const path = getStoredPhotoPath(uri);
  if (await RNFS.exists(path)) {
    await RNFS.unlink(path);
  }
};

export const clearStoredProfilePhoto = async (): Promise<void> => {
  const uri = profilePhotoPreference.get();
  try {
    if (uri) {
      await removeStoredProfilePhoto(uri);
    }
  } finally {
    profilePhotoPreference.set(null);
  }
};
