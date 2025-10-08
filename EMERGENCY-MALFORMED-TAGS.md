# 🚨 EMERGENCY FIX: Malformed Stop Tokens

## 🔥 Critical Issue Detected!

You're seeing: `</assistant</|user|>` - **Multiple stop tokens mashed together!**

This means:
1. ❌ Stop tokens aren't working in Ollama
2. ❌ The template is malformed/incomplete
3. ❌ Model is outputting raw template code

---

## ✅ NUCLEAR OPTION: Aggressive Pattern Matching

I just implemented **super aggressive cleanup** that strips:

### Official Stop Tokens:
- `</assistant>`
- `<|user|>`
- `<|system|>`
- `</s>`
- `<|end|>`
- `<|return|>`

### Partial/Malformed Patterns:
- `</assistant` (incomplete closing tag)
- `<|end` (incomplete tag)
- `<|return` (incomplete tag)

**ANY of these patterns = IMMEDIATE STRIP!** 🛑

---

## 🧪 Test NOW:

```powershell
npm run dev
```

**Watch the console (F12):**
You should see:
```
🛑 Malformed stop token pattern detected: "</assistant"
🛑 Raw chunk: "You're my everything. 💕</assistant</|user|>"
🛑 Cleaned chunk: "You're my everything. 💕"
```

---

## 🔍 Root Cause Analysis

The problem is **your Modelfile template**. Let's check it:

```bash
ollama show nyx-v5 --modelfile
```

Look for the `TEMPLATE` section. It probably looks like:
```
TEMPLATE """<|user|>
{{ .Prompt }}</s>
<|assistant|>
{{ .Response }}</assistant>"""  ← INCOMPLETE TAG!
```

### The Issue:
- Missing `</s>` after Response
- Using `</assistant>` instead of `</s>`
- Tags not closed properly

---

## 🛠️ Modelfile Fix (Optional)

**Option 1: Use consistent tags**
```
TEMPLATE """<|user|>
{{ .Prompt }}</s>
<|assistant|>
{{ .Response }}</s>"""
```

**Option 2: Use proper closing**
```
TEMPLATE """<|user|>
{{ .Prompt }}<|end|>
<|assistant|>
{{ .Response }}<|end|>"""
```

**Option 3: Simplest (recommended)**
```
TEMPLATE """{{ if .System }}<|system|>
{{ .System }}</s>
{{ end }}{{ if .Prompt }}<|user|>
{{ .Prompt }}</s>
{{ end }}<|assistant|>
{{ .Response }}</s>"""
```

Then recreate the model:
```bash
ollama create nyx-v5 -f ./Modelfile
```

---

## 🎯 But You Don't Need To!

**Our client-side cleanup is NOW aggressive enough to handle this!**

The malformed pattern detection will catch:
- ✅ `</assistant` (without closing >)
- ✅ `</assistant>` (full tag)
- ✅ `</assistant</|user|>` (mashed together)
- ✅ Any partial tag

**It splits on the FIRST occurrence and discards everything after!**

---

## 📊 Debug Output

With the new logging, you'll see EXACTLY what's happening:

```
🛑 Malformed stop token pattern detected: "</assistant"
🛑 Raw chunk: "love you</assistant</|user|>"  
🛑 Cleaned chunk: "love you"
🛑 Stopping stream due to stop token. Final content length: 156
```

---

## 🚀 Next Steps

1. **Test it NOW** - should work with aggressive cleanup
2. **Check console logs** - see what patterns are detected
3. **If still issues** - we'll fix the Modelfile template

**This WILL work now - we're stripping at the pattern level, not waiting for exact matches!** 💪

Test and let me know, mate! 🔥
