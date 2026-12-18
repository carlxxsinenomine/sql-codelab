import { useCallback, useRef, useState } from 'react';
import { getAutocompleteMatches } from '../../application/useCases/autocomplete.js';

const LINE_HEIGHT = 13 * 1.65;
const CHAR_WIDTH = 7.82;
const PAD_TOP = 12;
const PAD_LEFT = 60;

function useCodeEditor({ value, onChange, suggestionPool, onRun }) {
  const [suggestions, setSuggestions] = useState([]);
  const [suggSel, setSuggSel] = useState(0);
  const [suggAnchor, setSuggAnchor] = useState(null);

  const taRef = useRef(null);
  const hlRef = useRef(null);
  const lnRef = useRef(null);
  const suggListRef = useRef(null);

  const clearSuggestions = useCallback(() => {
    setSuggestions([]);
    setSuggAnchor(null);
  }, []);

  const onScroll = useCallback(() => {
    if (hlRef.current && taRef.current) {
      hlRef.current.scrollTop = taRef.current.scrollTop;
      hlRef.current.scrollLeft = taRef.current.scrollLeft;
    }
    if (lnRef.current && taRef.current) {
      lnRef.current.scrollTop = taRef.current.scrollTop;
    }
  }, []);

  function computeSuggestions(textarea) {
    const pos = textarea.selectionStart;
    const text = textarea.value;
    const { matches, wordStart, word } = getAutocompleteMatches(suggestionPool, text, pos);
    if (!matches.length) {
      setSuggestions([]);
      setSuggAnchor(null);
      return;
    }
    const before = text.slice(0, wordStart);
    const lineIdx = text.slice(0, pos).split('\n').length - 1;
    const colInLine = before.split('\n')[before.split('\n').length - 1].length;
    const top = PAD_TOP + (lineIdx + 1) * LINE_HEIGHT - (textarea.scrollTop || 0);
    const left = PAD_LEFT + colInLine * CHAR_WIDTH;
    setSuggestions(matches);
    setSuggSel(0);
    setSuggAnchor({ top, left, wordStart, word });
  }

  function applySuggestion(label) {
    const textarea = taRef.current;
    if (!textarea || !suggAnchor) return;
    const cursorPos = textarea.selectionStart;
    const before = value.slice(0, suggAnchor.wordStart);
    const after = value.slice(cursorPos);
    onChange(before + label + after);
    const newPos = suggAnchor.wordStart + label.length;
    requestAnimationFrame(() => {
      textarea.selectionStart = textarea.selectionEnd = newPos;
      textarea.focus();
    });
    clearSuggestions();
  }

  function onKeyDown(e) {
    if (suggestions.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSuggSel(current => {
          const next = Math.min(current + 1, suggestions.length - 1);
          requestAnimationFrame(() => {
            suggListRef.current?.children[next]?.scrollIntoView({ block: 'nearest' });
          });
          return next;
        });
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSuggSel(current => {
          const next = Math.max(current - 1, 0);
          requestAnimationFrame(() => {
            suggListRef.current?.children[next]?.scrollIntoView({ block: 'nearest' });
          });
          return next;
        });
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        clearSuggestions();
        return;
      }
      if (e.key === 'Tab' || e.key === 'Enter') {
        e.preventDefault();
        applySuggestion(suggestions[suggSel].label);
        return;
      }
    }
    if (onRun && (e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      onRun();
      return;
    }
    // Default Tab = 2-space indent
    if (e.key === 'Tab') {
      e.preventDefault();
      const textarea = taRef.current;
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      onChange(value.slice(0, start) + '  ' + value.slice(end));
      requestAnimationFrame(() => {
        textarea.selectionStart = textarea.selectionEnd = start + 2;
      });
      return;
    }
    // Auto-indentation on Enter (skip if Ctrl/Meta held — that's the Run shortcut)
    if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      const textarea = taRef.current;
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const beforeCursor = value.slice(0, start);
      const lines = beforeCursor.split('\n');
      const currentLine = lines[lines.length - 1];
      const indentMatch = currentLine.match(/^(\s*)/);
      const currentIndent = indentMatch ? indentMatch[1] : '';
      let openCount = 0;
      let closeCount = 0;
      for (const ch of currentLine) {
        if (['(', '[', '{'].includes(ch)) openCount++;
        if ([')', ']', '}'].includes(ch)) closeCount++;
      }
      const extraIndent = openCount > closeCount ? '  ' : '';
      const newIndent = currentIndent + extraIndent;
      onChange(value.slice(0, start) + '\n' + newIndent + value.slice(end));
      requestAnimationFrame(() => {
        textarea.selectionStart = textarea.selectionEnd = start + 1 + newIndent.length;
      });
      return;
    }
    // Smart bracket deletion: delete matching closing bracket when opening bracket is deleted
    const closingMap = { '(': ')', '[': ']', '{': '}' };
    const findMatchingClosing = (text, openPos, openBracket) => {
      const closeBracket = closingMap[openBracket];
      let depth = 1;
      for (let i = openPos + 1; i < text.length; i++) {
        if (text[i] === openBracket) depth++;
        if (text[i] === closeBracket) {
          depth--;
          if (depth === 0) return i;
        }
      }
      return -1;
    };
    if (e.key === 'Backspace') {
      const textarea = taRef.current;
      const start = textarea.selectionStart;
      const charBeforeCursor = value[start - 1];
      if (['(', '[', '{'].includes(charBeforeCursor)) {
        const matchingPos = findMatchingClosing(value, start - 1, charBeforeCursor);
        if (matchingPos !== -1) {
          e.preventDefault();
          const nextValue =
            value.slice(0, start - 1) +
            value.slice(start, matchingPos) +
            value.slice(matchingPos + 1);
          onChange(nextValue);
          requestAnimationFrame(() => {
            textarea.selectionStart = textarea.selectionEnd = start - 1;
          });
          return;
        }
      }
    }
    if (e.key === 'Delete') {
      const textarea = taRef.current;
      const start = textarea.selectionStart;
      const charAtCursor = value[start];
      if (['(', '[', '{'].includes(charAtCursor)) {
        const matchingPos = findMatchingClosing(value, start, charAtCursor);
        if (matchingPos !== -1) {
          e.preventDefault();
          const nextValue =
            value.slice(0, start) +
            value.slice(start + 1, matchingPos) +
            value.slice(matchingPos + 1);
          onChange(nextValue);
          requestAnimationFrame(() => {
            textarea.selectionStart = textarea.selectionEnd = start;
          });
          return;
        }
      }
    }
    // Skip over matching closing bracket
    if ([')', ']', '}'].includes(e.key)) {
      const textarea = taRef.current;
      const start = textarea.selectionStart;
      if (value[start] === e.key) {
        e.preventDefault();
        requestAnimationFrame(() => {
          textarea.selectionStart = textarea.selectionEnd = start + 1;
        });
        return;
      }
    }
    // Auto-close brackets
    if (['(', '[', '{'].includes(e.key)) {
      e.preventDefault();
      const textarea = taRef.current;
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const closing = closingMap[e.key];
      const selectedText = value.slice(start, end);
      onChange(value.slice(0, start) + e.key + selectedText + closing + value.slice(end));
      requestAnimationFrame(() => {
        textarea.selectionStart = textarea.selectionEnd = start + e.key.length;
      });
    }
  }

  return {
    taRef,
    hlRef,
    lnRef,
    suggListRef,
    suggestions,
    suggSel,
    suggAnchor,
    clearSuggestions,
    onScroll,
    computeSuggestions,
    applySuggestion,
    onKeyDown,
  };
}

export { useCodeEditor };
