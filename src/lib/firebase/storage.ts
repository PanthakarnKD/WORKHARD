import { getDownloadURL, getStorage, ref, uploadBytes } from 'firebase/storage'
import { getWorkhardFirestore } from './firestore'
import { assertSafeId, isValidProfileImage } from '../validation'

export async function uploadProfilePhoto(profileId: string, file: File) {
  assertSafeId(profileId)
  if (!isValidProfileImage(file)) {
    throw new Error('invalid-image')
  }
  const app = getWorkhardFirestore().app
  const storage = getStorage(app)
  const image = ref(storage, `workhard-demo-avatars/${profileId}/${Date.now()}`)
  await uploadBytes(image, file, { contentType: file.type })
  return getDownloadURL(image)
}
