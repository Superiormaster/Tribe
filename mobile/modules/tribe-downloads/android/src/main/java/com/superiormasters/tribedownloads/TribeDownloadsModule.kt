package com.superiormasters.tribedownloads

import android.content.ContentValues
import android.content.Context
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.io.IOException

class TribeDownloadsModule : Module() {

    override fun definition() = ModuleDefinition {

        Name("TribeDownloads")

        AsyncFunction("saveToDownloads") {
            localUri: String,
            originalFilename: String,
            mimeType: String ->

            val context = appContext.reactContext
                ?: throw Exception("Android context unavailable")

            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
                throw Exception("Android 10 or newer is required")
            }

            val sourceUri = Uri.parse(localUri)
            val resolver = context.contentResolver

            val safeName = File(originalFilename).name
                .replace(Regex("[\\\\/:*?\"<>|]"), "_")
                .trim()
                .ifBlank { "Tribe_Document" }

            var displayName = safeName

            val dotIndex = safeName.lastIndexOf('.')

            val baseName = if (dotIndex > 0) {
                safeName.substring(0, dotIndex)
            } else {
                safeName
            }

            val extension = if (dotIndex > 0) {
                safeName.substring(dotIndex)
            } else {
                ""
            }

            var suffix = 1

            while (fileExists(context, displayName)) {
                displayName = "${baseName}_$suffix$extension"
                suffix++
            }

            val relativePath =
                "${Environment.DIRECTORY_DOWNLOADS}/Tribe/"

            val values = ContentValues().apply {
                put(MediaStore.MediaColumns.DISPLAY_NAME, displayName)
                put(MediaStore.MediaColumns.MIME_TYPE, mimeType)
                put(MediaStore.MediaColumns.RELATIVE_PATH, relativePath)
                put(MediaStore.MediaColumns.IS_PENDING, 1)
            }

            val destinationUri = resolver.insert(
                MediaStore.Downloads.EXTERNAL_CONTENT_URI,
                values
            ) ?: throw IOException("Unable to create download entry")

            try {
                val inputStream = resolver.openInputStream(sourceUri)
                    ?: throw IOException("Unable to open downloaded document")

                inputStream.use { input ->
                    resolver.openOutputStream(destinationUri)?.use { output ->
                        input.copyTo(output)
                    } ?: throw IOException("Unable to write document")
                }

                val completedValues = ContentValues().apply {
                    put(MediaStore.MediaColumns.IS_PENDING, 0)
                }

                resolver.update(
                    destinationUri,
                    completedValues,
                    null,
                    null
                )

                mapOf(
                    "success" to true,
                    "filename" to displayName,
                    "uri" to destinationUri.toString(),
                    "path" to "Download/Tribe/$displayName"
                )

            } catch (error: Exception) {
                resolver.delete(destinationUri, null, null)
                throw error
            }
        }
    }

    private fun fileExists(context: Context, filename: String): Boolean {
        val projection = arrayOf(MediaStore.MediaColumns._ID)

        val selection =
            "${MediaStore.MediaColumns.DISPLAY_NAME} = ? AND " +
            "${MediaStore.MediaColumns.RELATIVE_PATH} = ?"

        val selectionArgs = arrayOf(
            filename,
            "${Environment.DIRECTORY_DOWNLOADS}/Tribe/"
        )

        context.contentResolver.query(
            MediaStore.Downloads.EXTERNAL_CONTENT_URI,
            projection,
            selection,
            selectionArgs,
            null
        )?.use { cursor ->
            return cursor.moveToFirst()
        }

        return false
    }
}
