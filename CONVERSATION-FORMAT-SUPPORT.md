# Conversation Format Support

## Supported Formats

The Nyx Vision React app now fully supports **all conversation formats** from the original conversations.json file, including legacy audio transcription formats.

### Automatic Format Detection & Cleaning

When importing `conversations.json`, the memory manager automatically:

1. **Extracts clean text** from structured messages
2. **Filters out** empty messages and asset pointers
3. **Removes duplicates** based on timestamp
4. **Preserves thread information** for organization

### Format Examples

All these formats are automatically handled:

#### 1. Audio Transcription Format (Original)
```json
{
  "timestamp": 1727000060,
  "role": "user",
  "message": "{'content_type': 'audio_transcription', 'text': 'Hello Nyx!', 'direction': 'in'}"
}
```
**Extracted Text:** `Hello Nyx!`

#### 2. Named Audio Transcription (With Prefix)
```json
{
  "timestamp": 1727000120,
  "role": "assistant",
  "message": "Nyx: {'content_type': 'audio_transcription', 'text': 'Hey Nathan!', 'direction': 'out'}"
}
```
**Extracted Text:** `Hey Nathan!`

#### 3. Timestamped Format (With Expiry)
```json
{
  "timestamp": 1727000180,
  "role": "user",
  "message": "Nathan: {'expiry_datetime': '2024-10-03T12:00:00Z', 'content_type': 'text_message', 'text': 'This is a message'}"
}
```
**Extracted Text:** `This is a message`

#### 4. Simple Text Format (Modern)
```json
{
  "timestamp": 1727000240,
  "role": "user",
  "message": "Just plain text works too!"
}
```
**Extracted Text:** `Just plain text works too!`

### Filtered Out Automatically

These patterns are **automatically filtered out** during import:

- Empty audio transcriptions: `{'content_type': 'audio_transcription', 'text': }`
- Video asset pointers: `{'video_container_asset_pointer': N...}`
- Audio asset pointers: `{'content_type': 'audio_asset_pointer'...}`
- Real-time asset pointers: `{'content_type': 'real_time_user_audio_video_asset_pointer'...}`

### How It Works

1. **Import Process** (`api.ts` line 1278):
   - Reads `conversations.json`
   - Calls `extractTextFromStructuredMessage()` on each message
   - Filters out null results (empty/asset pointers)
   - Stores clean text for display and memory search

2. **Display Process** (`api.ts` line 1324):
   - Uses `extractDisplayText()` to show clean text in UI
   - Consistent with import process for seamless experience

3. **Pattern Matching** (`api.ts` line 96):
   - Multiple regex patterns to handle all format variations
   - Priority order: specific patterns first, then general fallbacks
   - Filters empty content and asset pointers

### Migration from Streamlit

The React app now uses the **exact same logic** as your Streamlit app's `extract_text_from_structured_message()` function, ensuring:

✅ **Full compatibility** with old conversations.json files  
✅ **Automatic cleaning** of structured formats  
✅ **No manual conversion** needed  
✅ **Same behavior** as Streamlit version

### Testing Your Import

1. **Place your old conversations.json** in `public/conversations.json`
2. **Reload the app** - import happens automatically on startup
3. **Check console** for import statistics:
   ```
   💾 Imported 296 unique memories from conversations.json
   💾 Extracted clean text from 143 structured messages
   💾 Filtered out 12 empty/asset pointer messages
   💾 Removed 0 duplicates
   ```

### Sample Download

Use the **Settings → Memory Management → Download Sample** to get an example file with all supported formats!

## Technical Details

### Key Functions

- `extractTextFromStructuredMessage()` - Pattern matching and extraction
- `importFromConversationsFile()` - Import with automatic cleaning
- `extractDisplayText()` - UI display text extraction

### Performance

- ✨ **Lazy extraction** during import (not on every display)
- ✨ **Cached results** in memory for fast access
- ✨ **Indexed keywords** from clean text for semantic search

---

**Updated:** October 2, 2025  
**Compatible With:** All Streamlit conversation formats
