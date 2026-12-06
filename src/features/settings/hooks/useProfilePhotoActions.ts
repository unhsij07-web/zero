import {useCallback} from 'react';
import {errorCodes, isErrorWithCode, pick, types} from '@react-native-documents/picker';
import {appendErrorLog} from '../../../platform/errorLog';
import {profilePhotoPreference, removeStoredProfilePhoto, storeProfilePhoto} from '../../../platform/profilePhoto';
import {useReportFailure} from '../../../ui/hooks/useReportFailure';
import {useProfilePhoto} from '../../../ui/hooks/useProfilePhoto';

export const useProfilePhotoActions = () => {
  const photoUri = useProfilePhoto();
  const reportFailure = useReportFailure('settings.profilePhotoSaveFailed');
  const reportRemoveFailure = useReportFailure('settings.profilePhotoRemoveFailed');

  const choosePhoto = useCallback(async () => {
    let savedUri: string | null = null;
    try {
      const [selected] = await pick({type: [types.images], allowMultiSelection: false});
      if (!selected || selected.error || !selected.hasRequestedType) {
        throw new Error('The image picker did not return a readable image');
      }

      savedUri = await storeProfilePhoto(selected.uri, selected.name);
      profilePhotoPreference.set(savedUri);
    } catch (error) {
      if (isErrorWithCode(error) && error.code === errorCodes.OPERATION_CANCELED) {
        return;
      }
      if (savedUri && savedUri !== profilePhotoPreference.get()) {
        try {
          await removeStoredProfilePhoto(savedUri);
        } catch (cleanupError) {
          appendErrorLog(cleanupError, false);
        }
      }
      await reportFailure(error);
      return;
    }

    if (photoUri && photoUri !== savedUri) {
      try {
        await removeStoredProfilePhoto(photoUri);
      } catch (error) {
        appendErrorLog(error, false);
      }
    }
  }, [photoUri, reportFailure]);

  const removePhoto = useCallback(async () => {
    if (!photoUri) {
      return;
    }
    try {
      await removeStoredProfilePhoto(photoUri);
      profilePhotoPreference.set(null);
    } catch (error) {
      await reportRemoveFailure(error);
    }
  }, [photoUri, reportRemoveFailure]);

  return {photoUri, choosePhoto, removePhoto};
};
