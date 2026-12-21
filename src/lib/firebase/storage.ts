import { getDownloadURL, getStorage, ref, uploadBytes } from 'firebase/storage'
import { getWorkhardFirestore } from './firestore'

export async function uploadProfilePhoto(profileId: string, file: File) {
  if (
    !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
    file.size > 5 * 1024 * 1024
  ) {
    throw new Error('invalid-image')
  }
  const app = getWorkhardFirestore().app
  const storage = getStorage(app)
  const image = ref(storage, `workhard-demo-avatars/${profileId}/${Date.now()}`)
  await uploadBytes(image, file, { contentType: file.type })
  return getDownloadURL(image)
}
