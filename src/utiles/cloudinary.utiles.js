const cloudinary = require("cloudinary").v2

const MAX_COVER_IMAGE_BYTES = 10 * 1024 * 1024
const COVER_IMAGE_FOLDER = "blog-covers"

// CLOUDINARY_URL (cloudinary://<api_key>:<api_secret>@<cloud_name>, copied from the
// Cloudinary dashboard) takes priority over the three separate variables.
function readCloudinaryUrl() {
  const value = process.env.CLOUDINARY_URL?.trim()
  if (!value) {
    return {}
  }
  try {
    const url = new URL(value)
    if (url.protocol !== "cloudinary:") {
      return {}
    }
    return {
      cloudName: url.hostname,
      apiKey: decodeURIComponent(url.username),
      apiSecret: decodeURIComponent(url.password),
    }
  } catch (error) {
    console.error("CLOUDINARY_URL is not a valid cloudinary:// URL")
    return {}
  }
}

function getConfig() {
  const fromUrl = readCloudinaryUrl()
  const cloudName = fromUrl.cloudName || process.env.CLOUDINARY_CLOUD_NAME?.trim()
  const apiKey = fromUrl.apiKey || process.env.CLOUDINARY_API_KEY?.trim()
  const apiSecret = fromUrl.apiSecret || process.env.CLOUDINARY_API_SECRET?.trim()
  if (!cloudName || !apiKey || !apiSecret) {
    return null
  }
  cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret, secure: true })
  return { cloudName, apiKey, apiSecret }
}

// Signature that lets the browser upload one image straight to Cloudinary,
// so large files never pass through the (size-limited) serverless function.
function createUploadSignature() {
  const config = getConfig()
  if (!config) {
    return null
  }
  const timestamp = Math.round(Date.now() / 1000)
  const params = { timestamp, folder: COVER_IMAGE_FOLDER }
  const signature = cloudinary.utils.api_sign_request(params, config.apiSecret)
  return {
    cloudName: config.cloudName,
    apiKey: config.apiKey,
    timestamp,
    folder: COVER_IMAGE_FOLDER,
    signature,
    maxBytes: MAX_COVER_IMAGE_BYTES,
  }
}

// Confirms an uploaded asset exists in our account and folder, is an image, and is
// within the size limit. Oversized images are deleted. Returns { url, publicId }.
async function verifyCoverImage(publicId) {
  if (typeof publicId !== "string" || !publicId.startsWith(`${COVER_IMAGE_FOLDER}/`) || publicId.length > 300) {
    throw coverImageError("The cover image upload is invalid. Please upload it again.")
  }
  if (!getConfig()) {
    throw coverImageError("Image uploads are not configured on the server.", 503)
  }

  let resource
  try {
    resource = await cloudinary.api.resource(publicId, { resource_type: "image" })
  } catch (error) {
    throw coverImageError("The cover image could not be found. Please upload it again.")
  }

  if (resource.bytes > MAX_COVER_IMAGE_BYTES) {
    await deleteCoverImage(publicId)
    throw coverImageError("Cover image must be 10 MB or smaller.", 413)
  }

  return { url: resource.secure_url, publicId: resource.public_id }
}

async function deleteCoverImage(publicId) {
  if (!publicId || !getConfig()) {
    return
  }
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: "image", invalidate: true })
  } catch (error) {
    console.error("Could not delete Cloudinary image:", error.message)
  }
}

function coverImageError(message, status = 400) {
  const error = new Error(message)
  error.status = status
  error.isCoverImageError = true
  return error
}

module.exports = {
  MAX_COVER_IMAGE_BYTES,
  createUploadSignature,
  verifyCoverImage,
  deleteCoverImage,
}
