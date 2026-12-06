import {keepLocalCopy} from '@react-native-documents/picker';
import RNFS from 'react-native-fs';
import {
  clearStoredProfilePhoto,
  profilePhotoPreference,
  removeStoredProfilePhoto,
  storeProfilePhoto,
} from '../../../src/platform/profilePhoto';
import {StorageService} from '../../../src/platform/storage';

const keepLocalCopyMock = keepLocalCopy as jest.Mock;

beforeEach(() => {
  profilePhotoPreference.set(null);
  jest.clearAllMocks();
});

afterEach(() => jest.restoreAllMocks());

it('copies selected images into private documents storage and persists the resulting URI', async () => {
  const localUri = 'file:///tmp/documents/profile-photo-saved.png';
  keepLocalCopyMock.mockResolvedValueOnce([{status: 'success', sourceUri: 'content://gallery/image', localUri}]);

  const uri = await storeProfilePhoto('content://gallery/image', 'portrait.png');
  profilePhotoPreference.set(uri);
  profilePhotoPreference.invalidate();

  expect(uri).toBe(localUri);
  expect(keepLocalCopyMock).toHaveBeenCalledWith({
    files: [{uri: 'content://gallery/image', fileName: expect.stringMatching(/^profile-photo-.+\.png$/)}],
    destination: 'documentDirectory',
  });
  expect(profilePhotoPreference.get()).toBe(localUri);
});

it('removes the stored file and clears the preference', async () => {
  const uri = 'file:///tmp/documents/profile-photo-saved.jpg';
  profilePhotoPreference.set(uri);
  jest.spyOn(RNFS, 'exists').mockResolvedValue(true);
  const unlink = jest.spyOn(RNFS, 'unlink').mockResolvedValue();

  await clearStoredProfilePhoto();

  expect(unlink).toHaveBeenCalledWith('/tmp/documents/profile-photo-saved.jpg');
  expect(profilePhotoPreference.get()).toBeNull();
  expect(StorageService.contains('profilePhotoUri')).toBe(false);
});

it('refuses to delete a file outside the app documents directory', async () => {
  const unlink = jest.spyOn(RNFS, 'unlink');

  await expect(removeStoredProfilePhoto('file:///tmp/other-photo.jpg')).rejects.toThrow(
    'Refusing to remove a profile photo outside app storage',
  );
  expect(unlink).not.toHaveBeenCalled();
});
