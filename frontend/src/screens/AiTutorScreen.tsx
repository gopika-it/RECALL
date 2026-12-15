import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, CheckCircle, HelpCircle, Plus, Send, Sparkles } from 'lucide-react';
import { useLearning } from '../context/LearningContext';
import { TopBar } from '../components/Navigation/TopBar';
import { chatApi } from '../services/chatApi';
import { knowledgeApi } from '../services/knowledgeApi';
import { materialsApi } from '../services/materialsApi';
import { Concept, Resource } from '../types';

interface TutorMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  sources?: Array<{ materialId: string; materialName?: string; page?: number | null }>;
  saved?: boolean;
  failed?: boolean;
}

interface TutorConversation {
  id: string;
  created_at: string;
  updated_at: string;
  last_message: string | null;
}

function formatTime(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  return text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g).filter(Boolean).map((part, index) => {
    const key = `${keyPrefix}-${index}`;
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={key} className="px-1 py-0.5 rounded bg-[#F0EDF7] text-[#5844D1] font-mono text-[0.9em]">{part.slice(1, -1)}</code>;
    }
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={key} className="font-semibold">{part.slice(2, -2)}</strong>;
    }
    return <React.Fragment key={key}>{part}</React.Fragment>;
  });
}

const FormattedMessage: React.FC<{ content: string }> = ({ content }) => {
  const lines = content.split(/\r?\n/);
  const blocks: React.ReactNode[] = [];
  let paragraph: string[] = [];
  let list: string[] = [];
  let code: string[] | null = null;
  const flushParagraph = () => {
    if (paragraph.length) {
      blocks.push(<p key={`p-${blocks.length}`} className="whitespace-pre-wrap">{renderInline(paragraph.join(' '), `p-${blocks.length}`)}</p>);
      paragraph = [];
    }
  };
  const flushList = () => {
    if (list.length) {
      blocks.push(
        <ul key={`ul-${blocks.length}`} className="list-disc pl-5 space-y-1">
          {list.map((line, index) => <li key={`li-${index}`}>{renderInline(line, `li-${blocks.length}-${index}`)}</li>)}
        </ul>
      );
      list = [];
    }
  };
  lines.forEach((line) => {
    if (line.trim().startsWith('```')) {
      flushParagraph();
      flushList();
      if (code) {
        blocks.push(
          <pre key={`code-${blocks.length}`} className="max-w-full overflow-x-auto rounded-xl bg-[#25233A] text-[#F7F5FF] p-3 text-xs leading-relaxed font-mono">
            <code>{code.join('\n')}</code>
          </pre>
        );
        code = null;
      } else {
        code = [];
      }
      return;
    }
    if (code) {
      code.push(line);
      return;
    }
    if (!line.trim()) {
      flushParagraph();
      flushList();
      return;
    }
    const heading = line.match(/^(#{1,3})\s+(.+)$/);
    if (heading) {
      flushParagraph();
      flushList();
      const Tag = heading[1].length === 1 ? 'h3' : heading[1].length === 2 ? 'h4' : 'h5';
      blocks.push(<Tag key={`h-${blocks.length}`} className="font-semibold text-[#1E1F24]">{renderInline(heading[2], `h-${blocks.length}`)}</Tag>);
      return;
    }
    const bullet = line.match(/^\s*[-*]\s+(.+)$/);
    if (bullet) {
      flushParagraph();
      list.push(bullet[1]);
      return;
    }
    flushList();
    paragraph.push(line);
  });
  flushParagraph();
  flushList();
  if (code) {
    blocks.push(
      <pre key={`code-${blocks.length}`} className="max-w-full overflow-x-auto rounded-xl bg-[#25233A] text-[#F7F5FF] p-3 text-xs leading-relaxed font-mono">
        <code>{code.join('\n')}</code>
      </pre>
    );
  }
  return <div className="space-y-2 break-words">{blocks}</div>;
};

export const AiTutorScreen: React.FC = () => {
  const { selectedConceptId, selectedResourceId, navigateTo } = useLearning();
  const [concept, setConcept] = useState<Concept | null>(null);
  const [material, setMaterial] = useState<Resource | null>(null);
  const [messages, setMessages] = useState<TutorMessage[]>([]);
  const [conversations, setConversations] = useState<TutorConversation[]>([]);
  const [input, setInput] = useState('');
  const [loadingContext, setLoadingContext] = useState(true);
  const [sending, setSending] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const sendingRef = useRef(false);
  const materialId = concept?.resourceId || material?.id || '';

  useEffect(() => {
    let active = true;
    setLoadingContext(true);
    setError(null);
    setConcept(null);
    setMaterial(null);
    setMessages([]);
    setConversationId(null);
    setConversations([]);

    const loadContext = async () => {
      try {
        const selectedConcept = selectedConceptId
          ? await knowledgeApi.getConcept(selectedConceptId)
          : null;
        const resolvedMaterialId = selectedConcept?.resourceId || selectedResourceId;
        if (!resolvedMaterialId) {
          if (active) setError('Choose a learning material or knowledge card before starting a tutor chat.');
          return;
        }

        const [selectedMaterial] = await Promise.all([
          materialsApi.get(resolvedMaterialId),
        ]);
        if (!active) return;
        setConcept(selectedConcept);
        setMaterial(selectedMaterial);

        const history = await chatApi.list(resolvedMaterialId);
        if (!active) return;
        setConversations(history);
        if (history.length) {
          const conversation = await chatApi.get(history[0].id);
          if (!active) return;
          setConversationId(conversation.id);
          setMessages(conversation.messages.map((message) => ({
            id: message.id,
            role: message.role === 'user' ? 'user' : 'assistant',
            content: message.content,
            createdAt: message.created_at,
            sources: message.sources,
          })));
        }
      } catch (requestError) {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : 'Unable to load the learning context.');
        }
      } finally {
        if (active) setLoadingContext(false);
      }
    };

    void loadContext();
    return () => {
      active = false;
    };
  }, [selectedConceptId, selectedResourceId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const sendMessage = async (question: string, existingMessage?: TutorMessage) => {
    const trimmed = question.trim();
    if (!trimmed || !materialId || sendingRef.current) return;
    sendingRef.current = true;
    const userMessage: TutorMessage = existingMessage || {
      id: `pending-${Date.now()}`,
      role: 'user',
      content: trimmed,
      createdAt: new Date().toISOString(),
    };
    if (!existingMessage) {
      setMessages((current) => [...current, userMessage]);
      setInput('');
    } else {
      setMessages((current) => current.map((message) =>
        message.id === userMessage.id ? { ...message, failed: false } : message
      ));
    }
    setSending(true);
    setError(null);
    try {
      const response = await chatApi.send({
        materialId,
        conversationId,
        question: trimmed,
        conceptId: concept?.id,
      });
      setConversationId(response.conversationId);
      setConversations((current) => current.some((item) => item.id === response.conversationId)
        ? current.map((item) => item.id === response.conversationId
            ? { ...item, updated_at: new Date().toISOString(), last_message: trimmed }
            : item)
        : [{
            id: response.conversationId,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            last_message: trimmed,
          }, ...current]);
      setMessages((current) => [
        ...current.filter((message) => message.id !== userMessage.id),
        { ...userMessage, failed: false },
        {
          id: response.message.id,
          role: 'assistant',
          content: response.message.content,
          createdAt: new Date().toISOString(),
          sources: response.message.sources,
        },
      ]);
    } catch (requestError) {
      setMessages((current) => current.map((message) =>
        message.id === userMessage.id ? { ...message, failed: true } : message
      ));
      setError(requestError instanceof Error ? requestError.message : 'Unable to send your message.');
    } finally {
      setSending(false);
      sendingRef.current = false;
    }
  };

  const saveAsMaterial = async (message: TutorMessage) => {
    if (savingId || !material) return;
    setSavingId(message.id);
    setError(null);
    try {
      await materialsApi.uploadNotes(
        `${concept?.title || material.title} - Tutor Notes`,
        message.content
      );
      setMessages((current) =>
        current.map((item) => (item.id === message.id ? { ...item, saved: true } : item))
      );
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to save these notes.');
    } finally {
      setSavingId(null);
    }
  };

  const prompt = (text: string) => {
    void sendMessage(text);
  };

  return (
    <div id="screen-ai-tutor" className="h-[100dvh] bg-[#FAF8F5] w-full mx-auto flex flex-col overflow-hidden">
      <TopBar
        title="AI Tutor"
        subtitle={material?.title || 'Ask about your learning material'}
        showBack
        rightAction={
          concept ? (
            <button
              onClick={() => navigateTo('knowledge-card-detail', { conceptId: concept.id })}
              className="text-xs text-[#7C6EE6] font-semibold flex items-center gap-1"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Card</span>
            </button>
          ) : undefined
        }
      />

      <div className="w-full max-w-3xl mx-auto px-4 pt-3 shrink-0">
        <div className="py-2 px-3 rounded-2xl bg-[#ECE7F9]/70 border border-[#E0D8F4] text-[11px] text-[#5844D1]">
          {loadingContext ? 'Loading your learning context...' : (
            <span>Discussing <strong>{concept?.title || material?.title || 'your material'}</strong></span>
          )}
        </div>
      </div>

      {material && (
        <div className="w-full max-w-3xl mx-auto px-4 pt-3 flex gap-2 shrink-0">
          <select
            aria-label="Conversation history"
            value={conversationId || ''}
            disabled={loadingContext || sending}
            onChange={async (event) => {
              const nextId = event.target.value || null;
              setConversationId(nextId);
              setError(null);
              if (!nextId) {
                setMessages([]);
                return;
              }
              try {
                const conversation = await chatApi.get(nextId);
                setMessages(conversation.messages.map((message) => ({
                  id: message.id,
                  role: message.role === 'user' ? 'user' : 'assistant',
                  content: message.content,
                  createdAt: message.created_at,
                  sources: message.sources,
                })));
              } catch (requestError) {
                setError(requestError instanceof Error ? requestError.message : 'Unable to load this conversation.');
              }
            }}
            className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-[#EAE6DF] bg-white text-xs text-[#4A4E69]"
          >
            <option value="">New conversation</option>
            {conversations.map((conversation) => (
              <option key={conversation.id} value={conversation.id}>
                {formatTime(conversation.updated_at)} · {(conversation.last_message || 'Conversation').slice(0, 60)}
              </option>
            ))}
          </select>
          <button
            onClick={() => {
              setConversationId(null);
              setMessages([]);
              setError(null);
            }}
            disabled={sending || !conversationId}
            className="px-3 py-2 rounded-xl bg-[#ECE7F9] text-[#6C5CE7] text-xs font-semibold flex items-center gap-1 disabled:opacity-50"
          >
            <Plus className="w-3.5 h-3.5" /> New
          </button>
        </div>
      )}

      <main className="flex-1 min-h-0 w-full max-w-3xl mx-auto px-4 py-4 pb-40 space-y-4 overflow-y-auto">
        {error && (
          <div role="alert" className="p-3 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}
        {!loadingContext && !messages.length && !error && (
          <div className="py-12 px-5 text-center">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-[#ECE7F9] text-[#6C5CE7] flex items-center justify-center">
              <Sparkles className="w-6 h-6" />
            </div>
            <h2 className="mt-4 text-sm font-bold text-[#1E1F24]">What would you like to understand?</h2>
            <p className="mt-1 text-xs leading-relaxed text-[#717582]">
              Answers are grounded in the selected material. Start with a question or choose a prompt below.
            </p>
          </div>
        )}
        {messages.map((message) => {
          const isUser = message.role === 'user';
          return (
            <div key={message.id} className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
              <div className={`max-w-[94%] sm:max-w-[85%] p-4 sm:p-5 rounded-3xl text-sm leading-7 shadow-xs ${
                isUser
                  ? 'bg-[#7C6EE6] text-white rounded-br-sm'
                  : 'bg-white text-[#2D3142] border border-[#EAE6DF] rounded-bl-sm'
              }`}>
                {!isUser && (
                  <div className="flex items-center gap-1.5 mb-2 text-[#7C6EE6] font-semibold text-[10px]">
                    <Sparkles className="w-3 h-3" />
                    <span>RECALL Tutor</span>
                  </div>
                )}
                <FormattedMessage content={message.content} />
                {!isUser && Boolean(message.sources?.length) && (
                  <div className="mt-3 pt-2 border-t border-[#F2EFE9] text-[10px] text-[#717582]">
                    Sources: {message.sources?.map((source) =>
                      `${source.materialName || material?.title || 'Material'}${source.page ? `, page ${source.page}` : ''}`
                    ).join(' · ')}
                  </div>
                )}
                {!isUser && (
                  <button
                    onClick={() => void saveAsMaterial(message)}
                    disabled={message.saved || savingId === message.id || !material}
                    className="mt-3 pt-2 border-t border-[#F2EFE9] w-full text-left text-[11px] font-medium text-[#6C5CE7] disabled:text-[#8A8F9E]"
                  >
                    {message.saved ? (
                      <span className="inline-flex items-center gap-1"><CheckCircle className="w-3.5 h-3.5" /> Saved as a learning material</span>
                    ) : savingId === message.id ? 'Saving...' : 'Save as learning material'}
                  </button>
                )}
                {isUser && message.failed && (
                  <div className="mt-2 pt-2 border-t border-white/20 flex items-center justify-between gap-3">
                    <span className="text-[11px]">This message was not confirmed as sent.</span>
                    <button
                      onClick={() => void sendMessage(message.content, message)}
                      disabled={sending}
                      className="text-[11px] underline font-semibold disabled:opacity-50"
                    >
                      Retry
                    </button>
                  </div>
                )}
              </div>
              <span className="text-[10px] text-[#A0A4B0] mt-1 px-2">{formatTime(message.createdAt)}</span>
            </div>
          );
        })}
        {sending && <p className="text-xs text-[#717582] px-2">Tutor is preparing an answer...</p>}
        <div ref={messagesEndRef} />
      </main>

      <div className="fixed bottom-0 left-0 right-0 w-full z-40 bg-[#FAF8F5]/95 backdrop-blur-md border-t border-[#EAE6DF]">
        <div className="w-full max-w-3xl mx-auto px-4 py-2 flex gap-2 overflow-x-auto">
          {[
            'Explain this simply',
            'Give me an example',
            'What are the key ideas?',
          ].map((text) => (
            <button
              key={text}
              onClick={() => prompt(text)}
              disabled={loadingContext || sending || !materialId}
              className="py-1.5 px-3 rounded-full bg-white border border-[#EAE6DF] text-[11px] font-medium text-[#4A4E69] whitespace-nowrap disabled:opacity-50"
            >
              {text}
            </button>
          ))}
          {concept && (
            <button
              onClick={() => navigateTo('quiz-session', { conceptId: concept.id })}
              className="py-1.5 px-3 rounded-full bg-[#ECE7F9] text-[#6C5CE7] text-[11px] font-semibold whitespace-nowrap flex items-center gap-1"
            >
              <HelpCircle className="w-3 h-3" /> Generate quiz
            </button>
          )}
        </div>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void sendMessage(input);
          }}
          className="w-full max-w-3xl mx-auto px-3 pb-3 flex items-center gap-2"
        >
          <input
            id="tutor-chat-input"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            disabled={loadingContext || sending || !materialId}
            placeholder={`Ask about ${concept?.title || material?.title || 'your material'}...`}
            className="flex-1 min-w-0 px-4 py-3 bg-white rounded-2xl border border-[#EAE6DF] text-sm text-[#1E1F24] placeholder-[#A0A4B0] focus:outline-none focus:ring-2 focus:ring-[#7C6EE6]/30 focus:border-[#7C6EE6]"
          />
          <button
            id="tutor-send-btn"
            type="submit"
            disabled={!input.trim() || sending || loadingContext || !materialId}
            className="w-11 h-11 rounded-2xl bg-[#7C6EE6] disabled:bg-[#D5CFE8] text-white flex items-center justify-center shrink-0"
            aria-label="Send message"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
