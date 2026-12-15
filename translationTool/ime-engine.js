/**
 * Keyman-compatible longest-context-first rule engine for
 * taigi_viet_telex v2.0.1 (Taiwanese Pe̍h-ōe-jī), extended with
 * Z -> U+0323 (combining dot below) placed at the syllable's tone-mark position.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.TaigiVietTelexEngine = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const DOT_BELOW = "\u0323";
  const SUP_LOWER_N = "\u207F"; // ⁿ
  const SUP_UPPER_N = "\u1D3A"; // ᴺ

  // Precomposed POJ characters that already carry a tone mark
  const PRECOMPOSED_TONED_RE =
    /[áíúéóàìùèòâîûêôāīūēōăĭŭĕŏãĩũẽõḿńǹñÁÍÚÉÓÀÌÙÈÒÂÎÛÊÔĀĪŪĒŌĂĬŬĔŎÃĨŨẼÕḾŃǸÑ]/;

  // Combining above-tone marks used in POJ
  const COMBINING_TONE_RE = /[\u0300\u0301\u0302\u0303\u0304\u0306\u030D]/;

  // Trailing syllable fragment (letters, superscript ⁿ/ᴺ, and combining marks)
  const TRAILING_SYLLABLE_RE = /([\p{L}\u207F\u1D3A\u0300-\u036F]+)$/u;

  /**
   * Insert U+0323 right after the tone-bearing character (precomposed or base + above tone)
   * so OpenType ccmp dotless-i rules trigger cleanly across SIL Andika, Noto Sans, and fallbacks.
   *
   * @param {string} syl
   * @returns {string | null}
   */
  function addDotBelowToToned(syl) {
    for (let i = syl.length - 1; i >= 0; i--) {
      const ch = syl[i];
      if (COMBINING_TONE_RE.test(ch) || PRECOMPOSED_TONED_RE.test(ch)) {
        return syl.slice(0, i + 1) + DOT_BELOW + syl.slice(i + 1);
      }
    }
    return null;
  }

  class TaigiVietTelexEngine {
    /**
     * @param {Record<string, Record<string, string>>} pojRules
     */
    constructor(pojRules) {
      this.pojRules = pojRules || Object.create(null);

      this.maxCtxLen = Object.create(null);
      for (const key of Object.keys(this.pojRules)) {
        const bucket = this.pojRules[key];
        let maxLen = 0;
        for (const ctx of Object.keys(bucket)) {
          if (ctx.length > maxLen) maxLen = ctx.length;
        }
        this.maxCtxLen[key] = maxLen;
      }
    }

    /**
     * Raw Keyman longest-context-first lookup directly against pojRules.
     * Transparently maps uppercase superscript ᴺ (U+1D3A) to ⁿ (U+207F) during lookup
     * and restores ᴺ in the output so all uppercase nasalized tone rules work seamlessly.
     *
     * @param {string} beforeText
     * @param {string} key
     * @returns {{ matched: boolean, replaceLen?: number, output?: string, context?: string }}
     */
    matchRaw(beforeText, key) {
      const bucket = this.pojRules[key];
      if (!bucket) {
        return { matched: false };
      }

      const limit = Math.min(this.maxCtxLen[key] || 0, beforeText.length);
      for (let len = limit; len >= 0; len--) {
        const rawSuffix = len > 0 ? beforeText.slice(beforeText.length - len) : "";
        const hasUpperSupN = rawSuffix.includes(SUP_UPPER_N);
        const lookupSuffix = hasUpperSupN
          ? rawSuffix.replaceAll(SUP_UPPER_N, SUP_LOWER_N)
          : rawSuffix;
        if (Object.prototype.hasOwnProperty.call(bucket, lookupSuffix)) {
          const rawOut = bucket[lookupSuffix];
          return {
            matched: true,
            replaceLen: len,
            output: hasUpperSupN ? rawOut.replaceAll(SUP_LOWER_N, SUP_UPPER_N) : rawOut,
            context: rawSuffix,
          };
        }
      }

      return { matched: false };
    }

    /**
     * Probe the untoned syllable's tone-mark position using the exact taigi_viet_telex
     * rules, then insert U+0323 at that exact position.
     *
     * @param {string} beforeText
     * @returns {{ matched: boolean, replaceLen?: number, output?: string, context?: string }}
     */
    matchDotBelowUntoned(beforeText) {
      const isEnteringStop = /[ptkhPTKH]$/.test(beforeText);
      const probeKeys = isEnteringStop ? ["j", "J", "s", "S"] : ["s", "S"];

      let probe = null;
      for (const pk of probeKeys) {
        const candidate = this.matchRaw(beforeText, pk);
        if (candidate.matched && candidate.replaceLen > 0) {
          probe = candidate;
          break;
        }
      }
      if (!probe) {
        return { matched: false };
      }

      const ctx = probe.context;
      const tonedOut = probe.output;
      let diffIdx = 0;
      while (diffIdx < ctx.length && diffIdx < tonedOut.length && ctx[diffIdx] === tonedOut[diffIdx]) {
        diffIdx++;
      }

      const insertPos =
        diffIdx < tonedOut.length && COMBINING_TONE_RE.test(tonedOut[diffIdx])
          ? diffIdx
          : Math.min(diffIdx + 1, ctx.length);

      return {
        matched: true,
        replaceLen: ctx.length,
        context: ctx,
        output: ctx.slice(0, insertPos) + DOT_BELOW + ctx.slice(insertPos),
      };
    }

    /**
     * Find the longest matching rule for the text immediately preceding the caret,
     * including "--" -> " ·", "NN" -> "ᴺ", and "Z" -> U+0323 combining dot below.
     *
     * @param {string} beforeText Text before the caret (selectionStart)
     * @param {string} key Single character, 'BKSP', or 'SHIFT_BKSP'
     * @returns {{ matched: boolean, replaceLen?: number, output?: string, context?: string }}
     */
    match(beforeText, key) {
      // 0a. Uppercase "NN" -> "ᴺ" (U+1D3A), "ᴺ" + "N" -> "NN"
      if (key === "N") {
        if (beforeText.endsWith(SUP_UPPER_N)) {
          return { matched: true, replaceLen: 1, context: SUP_UPPER_N, output: "NN" };
        }
        if (beforeText.endsWith("N") && !beforeText.endsWith("ṲN")) {
          return { matched: true, replaceLen: 1, context: "N", output: SUP_UPPER_N };
        }
      }

      // 0b. Double hyphen "--" -> " ·" (space + U+00B7 middle dot), triple "-" -> literal "--"
      if (key === "-") {
        if (beforeText.endsWith("--")) {
          return { matched: true, replaceLen: 2, context: "--", output: "---" };
        }
        if (beforeText.endsWith(" \u00B7")) {
          return { matched: true, replaceLen: 2, context: " \u00B7", output: "--" };
        }
        if (beforeText.endsWith("-")) {
          return { matched: true, replaceLen: 1, context: "-", output: " \u00B7" };
        }
        return { matched: false };
      }

      if ((key === "BKSP" || key === "SHIFT_BKSP") && beforeText.endsWith(" \u00B7")) {
        return { matched: true, replaceLen: 2, context: " \u00B7", output: "-" };
      }

      const sylMatch = beforeText.match(TRAILING_SYLLABLE_RE);
      const syl = sylMatch ? sylMatch[1] : "";
      const hasDotBelow = syl.includes(DOT_BELOW);

      // 1. Z / z -> add (or double-tap undo) U+0323 combining dot below
      if (key === "z" || key === "Z") {
        if (!syl) {
          return { matched: false };
        }
        if (hasDotBelow) {
          return {
            matched: true,
            replaceLen: syl.length,
            context: syl,
            output: syl.replace(DOT_BELOW, "") + key,
          };
        }
        const dottedToned = addDotBelowToToned(syl);
        if (dottedToned) {
          return {
            matched: true,
            replaceLen: syl.length,
            context: syl,
            output: dottedToned,
          };
        }
        return this.matchDotBelowUntoned(beforeText);
      }

      // 2. Backspace strips U+0323 first if present in the trailing syllable
      if ((key === "BKSP" || key === "SHIFT_BKSP") && hasDotBelow) {
        return {
          matched: true,
          replaceLen: syl.length,
          context: syl,
          output: syl.replace(DOT_BELOW, ""),
        };
      }

      // 3. Preserve U+0323 transparently when adding/switching tones or transforming the syllable
      if (hasDotBelow) {
        const prefix = beforeText.slice(0, beforeText.length - syl.length);
        const dotIdx = syl.indexOf(DOT_BELOW);
        const cleanSyl = syl.replace(DOT_BELOW, "");
        const cleanBefore = prefix + cleanSyl;
        const raw = this.matchRaw(cleanBefore, key);

        if (!raw.matched) {
          return { matched: false };
        }

        if (raw.replaceLen <= cleanSyl.length) {
          const newCleanSyl =
            cleanSyl.slice(0, cleanSyl.length - raw.replaceLen) + raw.output;

          // Re-place U+0323 at the updated tone-mark position
          let reDotted = addDotBelowToToned(newCleanSyl);
          if (!reDotted) {
            const untoned = this.matchDotBelowUntoned(prefix + newCleanSyl);
            if (untoned.matched && untoned.replaceLen <= newCleanSyl.length) {
              reDotted =
                newCleanSyl.slice(0, newCleanSyl.length - untoned.replaceLen) +
                untoned.output;
            }
          }
          if (!reDotted) {
            const safePos = Math.min(dotIdx, newCleanSyl.length);
            reDotted =
              newCleanSyl.slice(0, safePos) + DOT_BELOW + newCleanSyl.slice(safePos);
          }

          return {
            matched: true,
            replaceLen: syl.length,
            context: syl,
            output: reDotted,
          };
        }
      }

      // 4. Standard taigi_viet_telex v2.0.1 rule lookup
      return this.matchRaw(beforeText, key);
    }

    /**
     * Pure helper to apply a keystroke at a given caret split.
     *
     * @param {string} beforeText
     * @param {string} afterText
     * @param {string} key
     */
    apply(beforeText, afterText, key) {
      const res = this.match(beforeText, key);
      if (!res.matched) {
        return { matched: false };
      }
      const prefix = beforeText.slice(0, beforeText.length - res.replaceLen);
      const nextText = prefix + res.output + afterText;
      const nextCaret = prefix.length + res.output.length;
      return {
        matched: true,
        text: nextText,
        caret: nextCaret,
        replaceLen: res.replaceLen,
        context: res.context,
        output: res.output,
      };
    }
  }

  return TaigiVietTelexEngine;
});
