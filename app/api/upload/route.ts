import { NextRequest, NextResponse } from "next/server"
import { BlobServiceClient, generateBlobSASQueryParameters, BlobSASPermissions, StorageSharedKeyCredential } from "@azure/storage-blob"

const connectionString = process.env.AZURE_STORAGE_CONNECTION_STRING
const containerName = process.env.AZURE_STORAGE_CONTAINER_NAME || "zyvox"

if (!connectionString) {
  console.error("Azure Storage connection string is not configured")
}

export async function POST(request: NextRequest) {
  if (!connectionString) {
    return NextResponse.json(
      { success: false, message: "Azure Storage is not configured" },
      { status: 500 }
    )
  }

  try {
    const formData = await request.formData()
    const file = formData.get("file") as File

    if (!file) {
      return NextResponse.json(
        { success: false, message: "No file provided" },
        { status: 400 }
      )
    }

    // Create BlobServiceClient
    const blobServiceClient = BlobServiceClient.fromConnectionString(connectionString)
    
    // Get container client
    const containerClient = blobServiceClient.getContainerClient(containerName)
    
    // Ensure container exists (SAS URLs work regardless of container access level)
    const containerExists = await containerClient.exists()
    if (!containerExists) {
      await containerClient.create()
    }
    
    // Generate unique blob name with timestamp and random string
    const timestamp = Date.now()
    const randomString = Math.random().toString(36).substring(2, 15)
    const fileExtension = file.name.split('.').pop() || ''
    const blobName = `${timestamp}-${randomString}.${fileExtension}`
    
    // Get block blob client
    const blockBlobClient = containerClient.getBlockBlobClient(blobName)
    
    // Convert file to buffer
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)
    
    // Upload file
    const uploadResponse = await blockBlobClient.upload(buffer, buffer.length, {
      blobHTTPHeaders: {
        blobContentType: file.type || "application/octet-stream"
      }
    })
    
    // Verify the blob exists and is accessible
    const blobExists = await blockBlobClient.exists()
    if (!blobExists) {
      throw new Error("Blob upload verification failed: blob does not exist after upload")
    }
    
    // Get blob properties to verify
    const properties = await blockBlobClient.getProperties()
    console.log(`[Upload] Blob properties:`, {
      contentType: properties.contentType,
      contentLength: properties.contentLength,
      lastModified: properties.lastModified
    })
    
    // Generate SAS URL for secure, time-limited access (valid for 7 days)
    // This allows the digitization API to access the blob without requiring public container access
    const accountName = connectionString.match(/AccountName=([^;]+)/)?.[1]
    const accountKey = connectionString.match(/AccountKey=([^;]+)/)?.[1]
    
    if (!accountName || !accountKey) {
      throw new Error("Could not extract account name or key from connection string")
    }
    
    const sharedKeyCredential = new StorageSharedKeyCredential(accountName, accountKey)
    const sasExpiryTime = new Date()
    sasExpiryTime.setDate(sasExpiryTime.getDate() + 7) // Valid for 7 days
    
    const sasQueryParams = generateBlobSASQueryParameters(
      {
        containerName,
        blobName,
        permissions: BlobSASPermissions.parse("r"), // Read only
        startsOn: new Date(),
        expiresOn: sasExpiryTime,
      },
      sharedKeyCredential
    )
    
    const sasUrl = `${blockBlobClient.url}?${sasQueryParams.toString()}`
    
    // Generate a documentId based on timestamp (similar to the example payload)
    const documentId = timestamp
    
    console.log(`[Upload] File uploaded successfully`)
    console.log(`[Upload] Container: ${containerName}, Blob: ${blobName}`)
    console.log(`[Upload] SAS URL generated (valid for 7 days)`)
    
    // Return the SAS URL and documentId
    return NextResponse.json({
      success: true,
      url: sasUrl,
      documentId: documentId
    })
  } catch (error) {
    console.error("Error uploading file to Azure:", error)
    return NextResponse.json(
      { 
        success: false, 
        message: `Failed to upload file: ${error instanceof Error ? error.message : "Unknown error"}` 
      },
      { status: 500 }
    )
  }
}
