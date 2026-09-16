# Sorogan App

This application is a learning platform designed to help users study and understand Arabic texts, particularly unvowelized "kitab gundul" (kitab kuning). Built with React and Vite, it offers interactive features and customizable display settings to enhance the learning experience.

## Features

*   **Interactive Learning Modes:**
    *   **Harakat Mode:** Toggle vowel markings (harakat) per word on click.
    *   **Translation Mode:** Toggle Indonesian translations per word on click.
    *   **Simbol Logat Mode:** Toggle traditional pesantren-style symbols per word on click.
    *   **Full Harakat/Translation/Simbol Logat:** Dedicated toggles to show all harakat, all translations, or all logat symbols at once.
*   **Customizable Display Settings:** Adjust Arabic font size, word spacing, line height, tooltip (translation) font size, Irab text size, and logat symbol size.
*   **Logat Symbol Customization:**
    *   **Symbol Color Coding:** Option to enable dynamic color coding for logat symbols based on their type (e.g., 'ف' for fa'il in red, 'مضف' for mudhaf in green). Colors are configured externally in `src/data/ngalogat-symbol-colors.json`.
    *   **Uniform Symbol Color:** When color coding is disabled, all logat symbols use a consistent, clearly visible color in both light and dark modes.
*   **Progress Tracking:** Tracks completed lessons.
*   **Theming:** Supports light and dark modes.
*   **Search and Filter:** Easily find lessons by title and filter by difficulty level (Ibtida’i, Mutawassit, Mutaqaddim).

## Toolbar Layout

The main interactive toggles are located in the learning toolbar at the top of the lesson page:

`[ Harakat Mode ] [ Translation Mode ] [ Simbol Logat ] | [ Show All Harakat ] [ Show All Simbol Logat ] | [ Full Translation ] [ Display Settings ]`

---

## XLSX Format for Simbol Logat Integration (and Lesson Data Structure)

To integrate `simbol-logat` symbols into your lesson content, you will need to extend your lesson data structure. The application expects `simbol_logat` information to be part of each word object within the `textData` array of your lesson JSON files.

**Important Note:** The `simbol_logat` array is **completely optional**. If a word object does not contain the `simbol_logat` property, or if the array is empty, the application will simply not display any simbol-logat for that specific word. The application will continue to function normally.

For each word, you can add a `simbol_logat` property, which should be an array of objects. Each object represents a single simbol-logat associated with that word.

**Structure of a `simbol_logat` object:**

```json
{
  "symbol": "string",  // The actual simbol-logat symbol (e.g., "ف", "ج", "م", "utawi")
  "position": "string" // Position relative to the Arabic word: "top", "bottom", "top-left", "top-right", "bottom-left", "bottom-right"
}
```

**Example of `wordData` with `simbol_logat`:**

```json
{
  "berharakat": "بِسْمِ",
  "gundul": "بسم",
  "terjemahan": "Dengan nama",
  "irab": "جار ومجرور",
  "simbol_logat": [
    { "symbol": "بِ", "position": "top-left" },
    { "symbol": "ج", "position": "top" }
  ]
}
```

**Color Coding:**

Colors for `simbol-logat` symbols are defined dynamically via theme primary color or `src/data/ngalogat-symbol-colors.json` file.

**Generating from XLSX:**

When generating your lesson JSON files from an XLSX (or any other source), you would need to:
1.  Ensure your XLSX includes column D for `simbol_logat` formatted as `symbol:position` (e.g. `م:top-right`).
2.  Parse these columns to construct the `simbol_logat` array for each word object in the resulting JSON.
