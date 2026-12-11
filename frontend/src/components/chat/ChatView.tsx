'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import api from '@/lib/api';
import { ChatMessage as APIChatMessage } from '@/types/api';
import ChatHistory from './ChatHistory';
import ChatInput from './ChatInput';
import ChatWelcome from './ChatWelcome';
import ChatError from './ChatError';
import { Button } from '@/components/ui';

interface ChatViewProps {
  projectId: number;
  hasDocuments?: boolean;
  hasEmbeddings?: boolean;
}

interface DisplayMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

const getErrorMessage = (err: unknown, fallback: string) => (
  err instanceof Error ? err.message : fallback
);

export default function ChatView({
  projectId,
  hasDocuments = false,
  hasEmbeddings = false
}: ChatViewProps) {
  const [messages, setMessages] = useState<DisplayMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [historyAttempt, setHistoryAttempt] = useState(0);
  const [historyFailed, setHistoryFailed] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const activeProjectIdRef = useRef(projectId);

  useEffect(() => {
    activeProjectIdRef.current = projectId;
  }, [projectId]);

  // Convert API chat messages to display format
  const convertToDisplayMessages = useCallback((apiMessages: APIChatMessage[]): DisplayMessage[] => {
    const displayMessages: DisplayMessage[] = [];

    apiMessages.forEach((msg) => {
      // Add user message
      displayMessages.push({
        role: 'user',
        content: msg.user_message,
        timestamp: msg.created_at,
      });

      // Add assistant response
      displayMessages.push({
        role: 'assistant',
        content: msg.ai_response,
        timestamp: msg.created_at,
      });
    });

    return displayMessages;
  }, []);

  // Load chat history whenever the active project changes.
  useEffect(() => {
    let isCancelled = false;
    activeProjectIdRef.current = projectId;
    setMessages([]);
    setError(null);
    setHistoryFailed(false);
    setIsLoading(false);

    const loadHistory = async () => {
      if (!hasDocuments || !hasEmbeddings) {
        if (!isCancelled) {
          setIsInitialLoading(false);
        }
        return;
      }

      try {
        setIsInitialLoading(true);
        const history = await api.chat.getHistory(projectId);
        if (isCancelled || activeProjectIdRef.current !== projectId) return;
        const displayMessages = convertToDisplayMessages(history);
        setMessages(displayMessages);
        setError(null);
      } catch (err) {
        if (isCancelled || activeProjectIdRef.current !== projectId) return;
        console.error('Failed to load chat history:', err);
        setHistoryFailed(true);
      } finally {
        if (!isCancelled && activeProjectIdRef.current === projectId) {
          setIsInitialLoading(false);
        }
      }
    };

    loadHistory();

    return () => {
      isCancelled = true;
    };
  }, [projectId, hasDocuments, hasEmbeddings, convertToDisplayMessages, historyAttempt]);

  // Send message handler
  const handleSendMessage = async (message: string) => {
    if (!message.trim() || isLoading) return false;
    const targetProjectId = projectId;

    // Add user message immediately for better UX
    const userMessage: DisplayMessage = {
      role: 'user',
      content: message,
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);
    setError(null);

    try {
      const response = await api.chat.sendMessage(targetProjectId, message);
      if (activeProjectIdRef.current !== targetProjectId) return false;

      // Add assistant response
      const assistantMessage: DisplayMessage = {
        role: 'assistant',
        content: response.ai_response,
        timestamp: response.created_at,
      };
      setMessages((prev) => [...prev, assistantMessage]);
      return true;
    } catch (err: unknown) {
      if (activeProjectIdRef.current !== targetProjectId) return false;
      console.error('Failed to send message:', err);
      setError(getErrorMessage(err, 'Failed to send message'));

      // Remove the optimistically added user message on error
      setMessages((prev) => prev.slice(0, -1));
      return false;
    } finally {
      if (activeProjectIdRef.current === targetProjectId) {
        setIsLoading(false);
      }
    }
  };

  // Clear chat history handler
  const handleClearHistory = async () => {
    if (!confirm('Are you sure you want to clear all chat history? This cannot be undone.')) {
      return;
    }

    const targetProjectId = projectId;

    try {
      setIsLoading(true);
      await api.chat.clearHistory(targetProjectId);
      if (activeProjectIdRef.current !== targetProjectId) return;
      setMessages([]);
      setError(null);
    } catch (err: unknown) {
      if (activeProjectIdRef.current !== targetProjectId) return;
      console.error('Failed to clear chat history:', err);
      setError(getErrorMessage(err, 'Failed to clear chat history'));
    } finally {
      if (activeProjectIdRef.current === targetProjectId) {
        setIsLoading(false);
      }
    }
  };

  // Show error states
  if (!hasDocuments) {
    return <ChatError type="no-documents" message="" />;
  }

  if (!hasEmbeddings) {
    return <ChatError type="no-embeddings" message="" />;
  }

  if (isInitialLoading) {
    return (
      <div className="flex flex-1 items-center justify-center p-16">
        <div className="text-center">
          <div className="mb-4 inline-block h-8 w-8 animate-spin rounded-full border-b-2 border-accent" />
          <p className="text-sm text-ink-muted">Loading chat history...</p>
        </div>
      </div>
    );
  }

  if (historyFailed) {
    return <ChatError type="error" message="Failed to load chat history" onRetry={() => setHistoryAttempt((attempt) => attempt + 1)} />;
  }

  return (
    <div className="flex h-full flex-col bg-surface-raised">
      {/* Header with clear button */}
      {messages.length > 0 && (
        <div className="flex items-center justify-between border-b border-border bg-surface px-4 py-3">
          <div className="flex items-center gap-2">
            <svg
              className="h-5 w-5 text-ink-muted"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
              />
            </svg>
            <span className="text-sm font-medium text-ink-muted">
              {messages.length} {messages.length === 1 ? 'message' : 'messages'}
            </span>
          </div>
          <Button
            onClick={handleClearHistory}
            variant="secondary"
            disabled={isLoading}
            className="text-sm text-ink-muted hover:text-error"
          >
            Clear History
          </Button>
        </div>
      )}

      {/* Chat content */}
      {messages.length === 0 ? (
        <ChatWelcome onSuggestionClick={handleSendMessage} />
      ) : (
        <ChatHistory messages={messages} isLoading={isLoading} />
      )}

      {/* Error banner */}
      {error && (
        <div className="border-t border-error/30 bg-error-soft px-4 py-2">
          <p role="alert" className="text-sm text-error">{error}</p>
        </div>
      )}

      {/* Input */}
      <ChatInput
        onSendMessage={handleSendMessage}
        disabled={isLoading || !hasDocuments || !hasEmbeddings}
        placeholder={
          isLoading
            ? 'Waiting for response...'
            : 'Ask a question about your documents...'
        }
      />
    </div>
  );
}
