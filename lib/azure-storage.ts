/**
 * Upload result containing URL and optional documentId
 */
export interface UploadResult {
  url: string
  documentId?: number | string
}

/**
 * Uploads a file to Azure Blob Storage via server-side API route and returns the blob URL and documentId
 * @param file - The file to upload
 * @returns Promise resolving to the upload result with URL and documentId
 */
export async function uploadFileToAzure(file: File): Promise<UploadResult> {
  try {
    const formData = new FormData()
    formData.append("file", file)

    const response = await fetch("/api/upload", {
      method: "POST",
      body: formData,
    })

    const data = await response.json()

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Failed to upload file")
    }

    return {
      url: data.url,
      documentId: data.documentId
    }
  } catch (error) {
    console.error("Error uploading file to Azure:", error)
    throw new Error(`Failed to upload file to Azure: ${error instanceof Error ? error.message : "Unknown error"}`)
  }
}

/**
 * Uploads multiple files to Azure Blob Storage
 * @param files - Array of files to upload
 * @returns Promise resolving to array of upload results (with URL and documentId) in the same order
 */
export async function uploadFilesToAzure(files: File[]): Promise<UploadResult[]> {
  const uploadPromises = files.map(file => uploadFileToAzure(file))
  return Promise.all(uploadPromises)
}
