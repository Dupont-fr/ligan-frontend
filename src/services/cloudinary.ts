import { apiPost } from '../lib/api'

const CLOUDINARY_CLOUD_NAME: string =
  (import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string | undefined) ?? 'ddnolovmg'

const CLOUDINARY_UPLOAD_PRESET: string =
  (import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET as string | undefined) ?? 'rony_hair_uploads'

const CLOUDINARY_UPLOAD_URL = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/upload`

export interface CloudinaryUploadResult {
  secure_url: string
  public_id: string
  asset_id: string
  format: string
  width: number
  height: number
  bytes: number
}

const MAX_DIMENSION = 1600
const JPEG_QUALITY = 0.82

async function compressImage(file: File): Promise<File> {
  if (file.type === 'image/gif') return file

  const objectUrl = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image()
      image.onload = () => resolve(image)
      image.onerror = () => reject(new Error('Impossible de lire l’image.'))
      image.src = objectUrl
    })

    let { width, height } = img
    const maxSide = Math.max(width, height)
    if (maxSide > MAX_DIMENSION) {
      const scale = MAX_DIMENSION / maxSide
      width = Math.round(width * scale)
      height = Math.round(height * scale)
    }

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) return file
    ctx.drawImage(img, 0, 0, width, height)

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY)
    })
    if (!blob) return file

    const name = file.name.replace(/\.[^.]+$/, '') + '.jpg'
    return new File([blob], name, { type: 'image/jpeg', lastModified: Date.now() })
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

export async function uploadImageToCloudinary(file: File): Promise<CloudinaryUploadResult> {
  const compressed = await compressImage(file)
  const formData = new FormData()
  formData.append('file', compressed)
  formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET)

  const response = await fetch(CLOUDINARY_UPLOAD_URL, {
    method: 'POST',
    body: formData,
  })

  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as { error?: { message?: string } } | null
    throw new Error(data?.error?.message ?? 'Échec de l’envoi de l’image. Réessayez.')
  }

  return (await response.json()) as CloudinaryUploadResult
}

export async function deleteCloudinaryPhoto(input: { publicId?: string; url?: string }): Promise<void> {
  try {
    await apiPost<{ deleted: boolean; reason?: string | null }>('/api/uploads/cloudinary/delete', input)
  } catch {
    // Ne pas bloquer l'UX si la suppression Cloudinary échoue (image orpheline possible).
  }
}
