"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";

import {
  getEditorPreferences,
  updateEditorPreferences,
} from "@/actions/editor-preferences";
import { DEFAULT_EDITOR_PREFERENCES, type EditorPreferences } from "@/lib/editor-preferences";

interface EditorPreferencesContextValue {
  preferences: EditorPreferences;
  /** False until the saved preferences arrive; editors use the defaults meanwhile. */
  isLoaded: boolean;
  loadError: string | null;
  reload: () => void;
  /** Applies the change at once and auto-saves it; reverts with an error toast if saving fails. */
  updatePreference: <K extends keyof EditorPreferences>(key: K, value: EditorPreferences[K]) => void;
}

const LOAD_ERROR = "Could not load your editor preferences.";
const SAVE_ERROR = "Could not save your editor preferences. Please try again.";

export const EditorPreferencesContext = createContext<EditorPreferencesContextValue | null>(null);

/** Loads the signed-in user's editor preferences once when the app shell mounts. */
export function EditorPreferencesProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState<EditorPreferences>(DEFAULT_EDITOR_PREFERENCES);
  const [isLoaded, setIsLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  // Last value the server confirmed, so a failed save can roll back to it.
  const savedRef = useRef<EditorPreferences>(DEFAULT_EDITOR_PREFERENCES);
  const preferencesRef = useRef(preferences);

  useEffect(() => {
    let active = true;
    getEditorPreferences()
      .then((result) => {
        if (!active) return;
        if (!result.success) {
          setLoadError(result.error);
          return;
        }
        savedRef.current = result.data;
        preferencesRef.current = result.data;
        setPreferences(result.data);
        setLoadError(null);
        setIsLoaded(true);
      })
      .catch(() => {
        if (active) setLoadError(LOAD_ERROR);
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  const reload = useCallback(() => {
    setLoadError(null);
    setAttempt((current) => current + 1);
  }, []);

  const updatePreference = useCallback(
    <K extends keyof EditorPreferences>(key: K, value: EditorPreferences[K]) => {
      const next = { ...preferencesRef.current, [key]: value };
      preferencesRef.current = next;
      setPreferences(next);

      const rollBack = (message: string) => {
        preferencesRef.current = savedRef.current;
        setPreferences(savedRef.current);
        toast.error(message);
      };

      updateEditorPreferences(next)
        .then((result) => {
          if (!result.success) return rollBack(result.error);
          savedRef.current = result.data;
          toast.success("Editor preferences saved");
        })
        .catch(() => rollBack(SAVE_ERROR));
    },
    [],
  );

  const value = useMemo(
    () => ({ preferences, isLoaded, loadError, reload, updatePreference }),
    [preferences, isLoaded, loadError, reload, updatePreference],
  );

  return <EditorPreferencesContext.Provider value={value}>{children}</EditorPreferencesContext.Provider>;
}

export function useEditorPreferences(): EditorPreferencesContextValue {
  const context = useContext(EditorPreferencesContext);
  if (!context) throw new Error("useEditorPreferences must be used inside EditorPreferencesProvider");
  return context;
}
