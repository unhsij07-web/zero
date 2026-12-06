import {usePreference} from './usePreference';
import {profilePhotoPreference} from '../../platform/profilePhoto';

export const useProfilePhoto = (): string | null => usePreference(profilePhotoPreference);
